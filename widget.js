(() => {
  // 1. 이미 위젯이 만들어져 있으면 중복 생성 방지
  if (document.getElementById("kau-chatbot-host")) return;

  // 2. Shadow DOM 생성 (학교 홈페이지 CSS와 충돌 방지)
  const host = document.createElement("div");
  host.id = "kau-chatbot-host";
  document.body.appendChild(host);
  const shadow = host.attachShadow({ mode: "open" });

  // 3. CSS (디자인 + 애니메이션) + HTML (레이아웃) 주입
  shadow.innerHTML = `
    <style>
      * {
        box-sizing: border-box;
        font-family: -apple-system, BlinkMacSystemFont, "Malgun Gothic", sans-serif;
      }

      /* 우측 하단 둥근 챗봇 버튼: 은은한 맥박(Pulse) + 호버 탄성 */
      .fab {
        position: fixed;
        right: 24px;
        bottom: 24px;
        width: 60px;
        height: 60px;
        padding: 0;
        border-radius: 50%;
        border: none;
        background: linear-gradient(135deg, #2563eb, #004098);
        color: #ffffff;
        cursor: pointer;
        overflow: hidden;
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 999999;

        opacity: 1;
        transform: scale(1) rotate(0deg);
        pointer-events: auto;
        transition:
          opacity 0.2s ease,
          transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1),
          box-shadow 0.25s ease;
      }

      .fab img {
        width: 100%;
        height: 100%;
        object-fit: contain;
        filter: brightness(0) invert(1);
        transform: scale(1.2);
        pointer-events: none;
        user-select: none;
      }

      .fab:hover {
        transform: scale(1.12) rotate(-6deg);
      }

      .fab:active {
        transform: scale(1.12) rotate(-6deg);
        filter: brightness(0.9);
      }

      /* 버튼이 빙글 돌며 사라지는 상태 */
      .fab.hidden {
        opacity: 0;
        transform: scale(0.2) rotate(90deg);
        pointer-events: none;
        animation: none;
      }

      /* 팝업 채팅창: 비율(clamp) 기반 기본 크기 + 원형에서 둥근 사각형으로 변신 */
      .panel {
        position: fixed;
        right: 24px;
        bottom: 24px;
        width: clamp(320px, 24vw, 400px);
        max-width: calc(100vw - 32px);
        height: clamp(460px, 68vh, 600px);
        max-height: calc(100vh - 48px);
        background: #ffffff;
        border-radius: 50%;
        box-shadow: 0 16px 40px rgba(0, 0, 0, 0.26);
        display: flex;
        flex-direction: column;
        overflow: hidden;
        z-index: 999999;

        opacity: 0;
        transform: scale(0.18) translateY(10px);
        transform-origin: bottom right;
        pointer-events: none;
        filter: blur(6px);
        transition:
          opacity 0.28s ease,
          transform 0.48s cubic-bezier(0.34, 1.56, 0.64, 1),
          border-radius 0.42s cubic-bezier(0.22, 1, 0.36, 1),
          filter 0.3s ease,
          width 0.32s cubic-bezier(0.22, 1, 0.36, 1),
          height 0.32s cubic-bezier(0.22, 1, 0.36, 1),
          right 0.32s cubic-bezier(0.22, 1, 0.36, 1),
          bottom 0.32s cubic-bezier(0.22, 1, 0.36, 1);
      }

      .panel.open {
        opacity: 1;
        transform: scale(1) translateY(0);
        border-radius: 20px;
        filter: blur(0px);
        pointer-events: auto;
      }

      /* 확장 모드: 화면 폭의 38% 비율 (최소 440px ~ 최대 680px), 세로 꽉 채움 */
      .panel.expanded {
        right: 20px;
        bottom: 16px;
        width: clamp(440px, 38vw, 680px);
        max-width: calc(100vw - 32px);
        height: calc(100vh - 32px);
        max-height: calc(100vh - 32px);
      }

      /* 모바일에서는 확장 시 전체 화면 */
      @media (max-width: 600px) {
        .panel.expanded {
          right: 0;
          bottom: 0;
          width: 100vw;
          max-width: 100vw;
          height: 100vh;
          max-height: 100vh;
          border-radius: 0;
        }
      }

      /* 내부 요소 시차(Stagger) 등장 */
      .panel .header,
      .panel .messages,
      .panel .input-area {
        opacity: 0;
        transform: translateY(12px);
        transition: opacity 0.3s ease, transform 0.35s cubic-bezier(0.22, 1, 0.36, 1);
      }

      .panel.open .header     { opacity: 1; transform: translateY(0); transition-delay: 0.08s; }
      .panel.open .messages   { opacity: 1; transform: translateY(0); transition-delay: 0.14s; }
      .panel.open .input-area { opacity: 1; transform: translateY(0); transition-delay: 0.20s; }

      /* 상단 헤더 */
      .header {
        background: #004098;
        color: #ffffff;
        padding: 14px 16px;
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
      }
      .header-title { font-size: 15px; font-weight: 700; }
      .header-sub { font-size: 11px; opacity: 0.85; margin-top: 2px; }

      .header-actions {
        display: flex;
        align-items: center;
        gap: 4px;
        flex-shrink: 0;
      }
      .icon-btn {
        width: 30px;
        height: 30px;
        padding: 0;
        border: none;
        border-radius: 8px;
        background: transparent;
        color: #ffffff;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: background 0.15s ease;
      }
      .icon-btn:hover {
        background: rgba(255, 255, 255, 0.18);
      }
      .icon-btn svg {
        width: 17px;
        height: 17px;
      }
      .expand-btn .icon-collapse {
        display: none;
      }
      .panel.expanded .expand-btn .icon-expand {
        display: none;
      }
      .panel.expanded .expand-btn .icon-collapse {
        display: block;
      }

      /* 채팅 메시지 영역 */
      .messages {
        flex: 1;
        padding: 14px;
        overflow-y: auto;
        background: #f5f7fb;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }

      @keyframes msg-pop {
        0%   { opacity: 0; transform: translateY(10px) scale(0.95); }
        100% { opacity: 1; transform: translateY(0) scale(1); }
      }

      .msg {
        max-width: 82%;
        padding: 10px 12px;
        border-radius: 12px;
        font-size: 13.5px;
        line-height: 1.45;
        word-break: break-word;
        white-space: pre-wrap;
        animation: msg-pop 0.45s cubic-bezier(0.34, 1.56, 0.64, 1);
      }
      .msg.bot {
        align-self: flex-start;
        background: #ffffff;
        color: #1f2937;
        border: 1px solid #e5e7eb;
        border-bottom-left-radius: 4px;
      }
      .msg.bot.stopped-msg {
        color: #6b7280;
        font-size: 12.5px;
        background: #f3f4f6;
        border-color: #e5e7eb;
      }
      .msg.user {
        align-self: flex-end;
        background: #004098;
        color: #ffffff;
        border-bottom-right-radius: 4px;
      }

      /* ========== 첫 화면 추천 질문 칩 (입력창 위 고정) ========== */
      .quick-chips {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        padding: 8px 12px 10px;
        background: #f5f7fb;
        animation: msg-pop 0.45s cubic-bezier(0.34, 1.56, 0.64, 1);
      }
      .quick-chip {
        padding: 7px 12px;
        border: 1px solid #bfdbfe;
        border-radius: 999px;
        background: #ffffff;
        color: #004098;
        font-size: 12.5px;
        font-weight: 600;
        cursor: pointer;
        text-align: left;
        transition: background 0.15s ease, border-color 0.15s ease, transform 0.12s ease;
      }
      .quick-chip:hover {
        background: #eff6ff;
        border-color: #60a5fa;
      }
      .quick-chip:active {
        transform: scale(0.96);
      }

      /* ========== 타이핑 인디케이터 (점 3개 / 상태 문구 시 미니 스피너) ========== */
      .msg.loading-msg {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 11px 14px;
        white-space: normal;
        flex-shrink: 0;
      }
      .typing-dots {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        height: 14px;
      }
      .typing-dots span {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: #004098;
        opacity: 0.4;
        animation: typing-bounce 1.2s ease-in-out infinite;
      }
      .typing-dots span:nth-child(2) {
        animation-delay: 0.16s;
      }
      .typing-dots span:nth-child(3) {
        animation-delay: 0.32s;
      }
      @keyframes typing-bounce {
        0%, 60%, 100% {
          transform: translateY(0);
          opacity: 0.35;
        }
        30% {
          transform: translateY(-5px);
          opacity: 1;
        }
      }

      /* 상태 문구가 있을 때는 점 3개 대신 깔끔한 미니 스피너 표시 */
      .loading-spinner {
        display: none;
        width: 14px;
        height: 14px;
        flex-shrink: 0;
        border: 2px solid #dbeafe;
        border-top-color: #004098;
        border-radius: 50%;
        animation: kau-spin 0.75s linear infinite;
      }
      @keyframes kau-spin {
        to { transform: rotate(360deg); }
      }

      .msg.loading-msg.has-status .typing-dots {
        display: none;
      }
      .msg.loading-msg.has-status .loading-spinner {
        display: inline-block;
      }

      .loading-status {
        font-size: 12.5px;
        font-weight: 500;
        color: #4b5563;
        display: none;
        animation: status-fade 0.3s ease;
      }
      .loading-status.visible {
        display: inline;
      }
      @keyframes status-fade {
        from { opacity: 0; transform: translateY(3px); }
        to   { opacity: 1; transform: translateY(0); }
      }

      /* 카톡 스타일 이미지 말풍선 */
      .msg.image-msg {
        padding: 0;
        background: transparent;
        border: none;
        overflow: hidden;
        max-width: 82%;
        flex-shrink: 0;
      }
      .msg.image-msg img {
        display: block;
        width: 100%;
        max-height: 240px;
        object-fit: cover;
        border-radius: 12px;
        border: 1px solid #e5e7eb;
        cursor: zoom-in;
        transition: transform 0.15s ease;
      }
      .msg.image-msg img:hover {
        transform: scale(1.02);
      }

      /* 여러 공지 리스트 카드 말풍선 (숫자 없음) */
      .msg.list-msg {
        width: 90%;
        max-width: 90%;
        padding: 10px;
        flex-shrink: 0;
        white-space: normal;
      }
      .list-msg-title {
        font-size: 11.5px;
        font-weight: 700;
        color: #6b7280;
        margin-bottom: 8px;
      }
      .notice-list {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .notice-item {
        width: 100%;
        text-align: left;
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 10px 12px;
        border-radius: 10px;
        border: 1px solid #e5e7eb;
        background: #f9fafb;
        cursor: pointer;
        transition: background 0.15s ease, border-color 0.15s ease, transform 0.12s ease, opacity 0.15s ease;
      }
      .notice-item:hover:not(:disabled) {
        background: #f0f5ff;
        border-color: #bfdbfe;
      }
      .notice-item:active:not(:disabled) {
        transform: scale(0.98);
      }
      .notice-item:disabled {
        opacity: 0.55;
        cursor: not-allowed;
      }
      .notice-info {
        flex: 1;
        min-width: 0;
      }
      .notice-item-title {
        font-size: 12.5px;
        font-weight: 600;
        color: #111827;
        line-height: 1.35;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }
      .notice-item-date {
        font-size: 11px;
        color: #6b7280;
        margin-top: 3px;
      }
      .notice-arrow {
        flex-shrink: 0;
        width: 16px;
        height: 16px;
        color: #9ca3af;
      }
      .notice-item:hover:not(:disabled) .notice-arrow {
        color: #004098;
      }

      /* ========== 1초 호버 미리보기 팝업 (카톡 스타일) ========== */
      .hover-preview {
        position: fixed;
        width: 260px;
        background: #ffffff;
        border: 1px solid #e5e7eb;
        border-radius: 14px;
        box-shadow: 0 14px 36px rgba(0, 0, 0, 0.22);
        overflow: hidden;
        z-index: 2147483646;
        pointer-events: none;

        opacity: 0;
        transform: translateX(8px) scale(0.95);
        transition: opacity 0.22s ease, transform 0.24s cubic-bezier(0.22, 1, 0.36, 1);
      }
      .hover-preview.show {
        opacity: 1;
        transform: translateX(0) scale(1);
      }
      .preview-img {
        display: block;
        width: 100%;
        height: 135px;
        object-fit: cover;
        background: #f3f4f6;
        border-bottom: 1px solid #e5e7eb;
      }
      .preview-body {
        padding: 12px;
      }
      .preview-title {
        font-size: 13px;
        font-weight: 700;
        color: #111827;
        line-height: 1.35;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }
      .preview-date {
        font-size: 11px;
        color: #6b7280;
        margin-top: 4px;
      }
      .preview-desc {
        font-size: 12px;
        color: #374151;
        line-height: 1.45;
        margin-top: 8px;
        display: -webkit-box;
        -webkit-line-clamp: 4;
        -webkit-box-orient: vertical;
        overflow: hidden;
        white-space: pre-wrap;
      }

      /* 첨부파일 전용 말풍선 */
      .msg.file-msg {
        width: 88%;
        max-width: 88%;
        padding: 10px;
        flex-shrink: 0;
        white-space: normal;
      }
      .file-msg-title {
        font-size: 11.5px;
        font-weight: 700;
        color: #6b7280;
        margin-bottom: 8px;
      }
      .file-list {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .file-item {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 8px 10px;
        border-radius: 10px;
        border: 1px solid #e5e7eb;
        background: #f9fafb;
        color: #1f2937;
        text-decoration: none;
        transition: background 0.15s ease, border-color 0.15s ease;
      }
      .file-item:hover {
        background: #f0f5ff;
        border-color: #bfdbfe;
      }
      .file-badge {
        flex-shrink: 0;
        min-width: 40px;
        height: 28px;
        padding: 0 6px;
        border-radius: 6px;
        font-size: 10px;
        font-weight: 800;
        color: #ffffff;
        background: #64748b;
        display: flex;
        align-items: center;
        justify-content: center;
        letter-spacing: 0.3px;
      }
      .file-badge.pdf  { background: #dc2626; }
      .file-badge.hwp,
      .file-badge.hwpx { background: #2563eb; }
      .file-badge.xls,
      .file-badge.xlsx { background: #16a34a; }
      .file-badge.doc,
      .file-badge.docx { background: #1d4ed8; }
      .file-badge.zip  { background: #d97706; }

      .file-info {
        flex: 1;
        min-width: 0;
      }
      .file-name {
        font-size: 12.5px;
        font-weight: 600;
        color: #111827;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .file-size {
        font-size: 11px;
        color: #6b7280;
        margin-top: 2px;
      }
      .file-dl-icon {
        flex-shrink: 0;
        width: 18px;
        height: 18px;
        color: #004098;
      }

      /* 출처 하이퍼링크 버튼 영역 */
      .sources {
        margin-top: 8px;
        padding-top: 6px;
        border-top: 1px solid #e5e7eb;
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .sources a {
        display: inline-block;
        margin-top: 2px;
        padding: 6px 10px;
        background: #f0f5ff;
        border-radius: 8px;
        color: #004098;
        font-size: 12px;
        font-weight: 600;
        text-decoration: none;
        transition: background 0.15s ease;
      }
      .sources a:hover {
        background: #e0ebff;
        text-decoration: none;
      }

      /* 하단 입력창 */
      .input-area {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 10px;
        border-top: 1px solid #e5e7eb;
        background: #ffffff;
      }
      .input-area input {
        flex: 1;
        padding: 9px 14px;
        border: 1px solid #d1d5db;
        border-radius: 20px;
        font-size: 13.5px;
        outline: none;
        transition: border-color 0.15s ease;
      }
      .input-area input:focus { border-color: #004098; }

      /* 원형 전송 / 정지 버튼 */
      .send-btn {
        width: 38px;
        height: 38px;
        flex-shrink: 0;
        border: none;
        border-radius: 50%;
        background: #004098;
        color: #ffffff;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        overflow: hidden;
        transition: background 0.15s ease, transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);
      }
      .send-btn:hover {
        background: #14439b;
        transform: scale(1.08);
      }
      .send-btn:active {
        transform: scale(0.92);
      }

      /* 아이콘 전환: 기본은 종이비행기, 생성 중엔 정지 네모 */
      .send-btn .icon-plane {
        width: 18px;
        height: 18px;
        display: block;
        transform: translate(-1px, 1px);
      }
      .send-btn .icon-stop {
        width: 13px;
        height: 13px;
        display: none;
        border-radius: 3px;
        background: #ffffff;
      }

      .send-btn.is-stop {
        background: #e5e7eb;
        color: #1f2937;
      }
      .send-btn.is-stop:hover {
        background: #d1d5db;
      }
      .send-btn.is-stop .icon-plane {
        display: none;
      }
      .send-btn.is-stop .icon-stop {
        display: block;
        background: #1f2937;
        animation: stop-pop 0.22s cubic-bezier(0.34, 1.56, 0.64, 1);
      }
      @keyframes stop-pop {
        from { transform: scale(0.4); opacity: 0; }
        to   { transform: scale(1); opacity: 1; }
      }

      /* ========== 전체 화면 이미지 확대 모달 (카톡 스타일) ========== */
      .lightbox {
        position: fixed;
        inset: 0;
        background: rgba(0, 0, 0, 0.86);
        backdrop-filter: blur(4px);
        z-index: 2147483647;
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: hidden;

        opacity: 0;
        pointer-events: none;
        transition: opacity 0.22s ease;
      }
      .lightbox.open {
        opacity: 1;
        pointer-events: auto;
      }

      .lightbox-img {
        max-width: 90vw;
        max-height: 85vh;
        object-fit: contain;
        border-radius: 6px;
        box-shadow: 0 12px 40px rgba(0, 0, 0, 0.5);
        user-select: none;
        -webkit-user-drag: none;
        cursor: zoom-in;
        transform-origin: center center;
        transition: transform 0.18s ease-out;
      }
      .lightbox-img.dragging {
        transition: none;
        cursor: grabbing;
      }
      .lightbox-img.zoomed {
        cursor: grab;
      }

      /* 우측 상단 X 닫기 버튼 (SVG 정중앙 정렬) */
      .lightbox-close {
        position: fixed;
        top: 20px;
        right: 24px;
        width: 42px;
        height: 42px;
        padding: 0;
        border: none;
        border-radius: 50%;
        background: rgba(255, 255, 255, 0.16);
        color: #ffffff;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: background 0.15s ease, transform 0.15s ease;
      }
      .lightbox-close svg {
        width: 20px;
        height: 20px;
      }
      .lightbox-close:hover {
        background: rgba(255, 255, 255, 0.3);
        transform: scale(1.08);
      }

      /* 하단 확대/축소 컨트롤 바 */
      .lightbox-controls {
        position: fixed;
        bottom: 24px;
        left: 50%;
        transform: translateX(-50%);
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 6px 10px;
        border-radius: 999px;
        background: rgba(30, 30, 30, 0.78);
        border: 1px solid rgba(255, 255, 255, 0.14);
        backdrop-filter: blur(6px);
      }
      .lightbox-controls button {
        background: transparent;
        border: none;
        color: #ffffff;
        font-size: 16px;
        font-weight: 700;
        min-width: 32px;
        height: 30px;
        padding: 0 8px;
        border-radius: 999px;
        cursor: pointer;
        transition: background 0.15s ease;
      }
      .lightbox-controls button:hover {
        background: rgba(255, 255, 255, 0.18);
      }
      .lightbox-scale {
        color: #e5e7eb;
        font-size: 12.5px;
        font-weight: 600;
        min-width: 48px;
        text-align: center;
        cursor: pointer;
      }
    </style>

    <!-- 챗봇 열기 버튼 -->
    <button class="fab" id="fab" aria-label="KAU AI 챗봇 열기">
      <img src="./chatbot_logo.png" alt="KAU AI 챗봇" />
    </button>

    <!-- 팝업 채팅창 -->
    <div class="panel" id="panel">
      <div class="header">
        <div>
          <div class="header-title">KAU AI 학사 챗봇</div>
          <div class="header-sub">학교 공지·학사 정보를 근거 링크와 함께 안내합니다</div>
        </div>
        <div class="header-actions">
          <button type="button" class="icon-btn expand-btn" id="expandBtn" aria-label="크게 보기" title="크게 보기">
            <svg class="icon-expand" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="15 3 21 3 21 9"></polyline>
              <polyline points="9 21 3 21 3 15"></polyline>
              <line x1="21" y1="3" x2="14" y2="10"></line>
              <line x1="3" y1="21" x2="10" y2="14"></line>
            </svg>
            <svg class="icon-collapse" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="4 14 10 14 10 20"></polyline>
              <polyline points="20 10 14 10 14 4"></polyline>
              <line x1="14" y1="10" x2="21" y2="3"></line>
              <line x1="3" y1="21" x2="10" y2="14"></line>
            </svg>
          </button>
          <button type="button" class="icon-btn" id="closeBtn" aria-label="닫기" title="닫기">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>
      </div>

      <div class="messages" id="messages">
        <div class="msg bot">안녕하세요! 한국항공대학교 공지사항, 학사일정, 신청 방법 등 궁금한 점을 물어보세요.</div>
      </div>

      <div class="quick-chips" id="quickChips"></div>

      <form class="input-area" id="chatForm">
        <input type="text" id="chatInput" placeholder="질문을 입력하세요..." autocomplete="off" />
        <button type="button" class="send-btn" id="sendBtn" aria-label="전송" title="전송">
          <svg class="icon-plane" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <line x1="22" y1="2" x2="11" y2="13"></line>
            <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
          </svg>
          <span class="icon-stop" aria-hidden="true"></span>
        </button>
      </form>
    </div>

    <!-- 1초 호버 미리보기 팝업 -->
    <div class="hover-preview" id="hoverPreview"></div>

    <!-- 전체 화면 이미지 뷰어 -->
    <div class="lightbox" id="lightbox">
      <button class="lightbox-close" id="lightboxClose" aria-label="닫기" title="닫기">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <line x1="18" y1="6" x2="6" y2="18"></line>
          <line x1="6" y1="6" x2="18" y2="18"></line>
        </svg>
      </button>
      <img class="lightbox-img" id="lightboxImg" src="" alt="확대 이미지" />
      <div class="lightbox-controls">
        <button id="zoomOutBtn" title="축소">−</button>
        <span class="lightbox-scale" id="zoomLabel" title="원래 크기로">100%</span>
        <button id="zoomInBtn" title="확대">+</button>
      </div>
    </div>
  `;

  // 4. 요소 가져오기
  const fab = shadow.getElementById("fab");
  const panel = shadow.getElementById("panel");
  const expandBtn = shadow.getElementById("expandBtn");
  const closeBtn = shadow.getElementById("closeBtn");
  const messages = shadow.getElementById("messages");
  const quickChips = shadow.getElementById("quickChips");
  const chatForm = shadow.getElementById("chatForm");
  const chatInput = shadow.getElementById("chatInput");
  const sendBtn = shadow.getElementById("sendBtn");
  const hoverPreview = shadow.getElementById("hoverPreview");

  // 라이트박스(이미지 확대 모달) 요소
  const lightbox = shadow.getElementById("lightbox");
  const lightboxImg = shadow.getElementById("lightboxImg");
  const lightboxClose = shadow.getElementById("lightboxClose");
  const zoomInBtn = shadow.getElementById("zoomInBtn");
  const zoomOutBtn = shadow.getElementById("zoomOutBtn");
  const zoomLabel = shadow.getElementById("zoomLabel");

  // ========== 추천 질문 칩 ==========
  const SUGGESTED_QUESTIONS = [
    "챗봇 관련 공지를 찾아줘",
    "AI 관련 공지를 찾아줘",
    "오래 걸리는 질문",
  ];

  function renderQuickChips() {
    if (!quickChips) return;
    quickChips.innerHTML = "";
    SUGGESTED_QUESTIONS.forEach((text) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "quick-chip";
      btn.textContent = text;
      btn.addEventListener("click", () => {
        if (isBusy) return;
        chatInput.value = text;
        submitQuestion();
      });
      quickChips.appendChild(btn);
    });
  }

  function removeQuickChips() {
    if (quickChips) quickChips.remove();
  }

  renderQuickChips();

  // AbortSignal을 지원하는 딜레이 도우미 (정지 클릭 시 즉시 취소)
  const delay = (ms, signal) =>
    new Promise((resolve, reject) => {
      if (signal?.aborted) {
        reject(new DOMException("Aborted", "AbortError"));
        return;
      }
      const timer = setTimeout(() => {
        if (signal) signal.removeEventListener("abort", onAbort);
        resolve();
      }, ms);
      const onAbort = () => {
        clearTimeout(timer);
        reject(new DOMException("Aborted", "AbortError"));
      };
      if (signal) signal.addEventListener("abort", onAbort, { once: true });
    });

  // ========== 생성 중 상태 & 정지 제어 ==========
  let isBusy = false;
  let activeController = null;

  function setBusy(busy) {
    isBusy = busy;
    sendBtn.classList.toggle("is-stop", busy);
    sendBtn.setAttribute("aria-label", busy ? "답변 중지" : "전송");
    sendBtn.setAttribute("title", busy ? "답변 중지" : "전송");

    // 대화 중 공지 리스트 버튼 중복 클릭 방지 (입력창은 자유롭게 타이핑 가능)
    messages.querySelectorAll(".notice-item").forEach((btn) => {
      btn.disabled = busy;
    });
  }

  function stopGeneration() {
    if (activeController) {
      activeController.abort();
      activeController = null;
    }
  }

  // ========== 1초 호버 미리보기 제어 ==========
  let previewTimer = null;

  function hidePreview() {
    if (previewTimer) {
      clearTimeout(previewTimer);
      previewTimer = null;
    }
    hoverPreview.classList.remove("show");
  }

  function showPreview(notice, targetEl) {
    hoverPreview.innerHTML = "";

    if (notice.image_url) {
      const img = document.createElement("img");
      img.className = "preview-img";
      img.src = notice.image_url;
      img.alt = notice.title || "미리보기 이미지";
      hoverPreview.appendChild(img);
    }

    const body = document.createElement("div");
    body.className = "preview-body";

    const title = document.createElement("div");
    title.className = "preview-title";
    title.textContent = notice.title || "제목 없음";
    body.appendChild(title);

    if (notice.date) {
      const date = document.createElement("div");
      date.className = "preview-date";
      date.textContent = notice.date;
      body.appendChild(date);
    }

    if (notice.answer) {
      const desc = document.createElement("div");
      desc.className = "preview-desc";
      desc.textContent = notice.answer;
      body.appendChild(desc);
    }

    hoverPreview.appendChild(body);

    const panelRect = panel.getBoundingClientRect();
    const itemRect = targetEl.getBoundingClientRect();
    const previewWidth = 260;
    const gap = 12;

    let left = panelRect.left - previewWidth - gap;
    if (left < 12) {
      left = Math.max(12, window.innerWidth - previewWidth - 12);
    }

    hoverPreview.style.left = `${left}px`;
    hoverPreview.style.top = "0px";
    const previewHeight = hoverPreview.offsetHeight || 220;

    let top = itemRect.top;
    if (top + previewHeight > window.innerHeight - 16) {
      top = window.innerHeight - previewHeight - 16;
    }
    if (top < 16) top = 16;

    hoverPreview.style.top = `${top}px`;
    hoverPreview.classList.add("show");
  }

  messages.addEventListener("scroll", hidePreview);

  // ========== 라이트박스 상태 & 동작 ==========
  let scale = 1;
  let panX = 0;
  let panY = 0;
  let isDragging = false;
  let dragStartX = 0;
  let dragStartY = 0;

  function applyTransform() {
    lightboxImg.style.transform = `translate(${panX}px, ${panY}px) scale(${scale})`;
    zoomLabel.textContent = `${Math.round(scale * 100)}%`;
    lightboxImg.classList.toggle("zoomed", scale > 1);
  }

  function resetZoom() {
    scale = 1;
    panX = 0;
    panY = 0;
    applyTransform();
  }

  function changeZoom(delta) {
    scale = Math.min(4, Math.max(0.5, Number((scale + delta).toFixed(2))));
    if (scale <= 1) {
      panX = 0;
      panY = 0;
    }
    applyTransform();
  }

  function openLightbox(imgUrl, altText) {
    hidePreview();
    lightboxImg.src = imgUrl;
    lightboxImg.alt = altText || "확대 이미지";
    resetZoom();
    lightbox.classList.add("open");
  }

  function closeLightbox() {
    lightbox.classList.remove("open");
    isDragging = false;
    lightboxImg.classList.remove("dragging");
  }

  lightboxClose.addEventListener("click", closeLightbox);
  zoomInBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    changeZoom(0.25);
  });
  zoomOutBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    changeZoom(-0.25);
  });
  zoomLabel.addEventListener("click", (e) => {
    e.stopPropagation();
    resetZoom();
  });

  lightbox.addEventListener("click", (e) => {
    if (e.target === lightbox) closeLightbox();
  });

  lightbox.addEventListener(
    "wheel",
    (e) => {
      if (!lightbox.classList.contains("open")) return;
      e.preventDefault();
      changeZoom(e.deltaY < 0 ? 0.2 : -0.2);
    },
    { passive: false }
  );

  lightboxImg.addEventListener("dblclick", (e) => {
    e.stopPropagation();
    if (scale > 1) resetZoom();
    else {
      scale = 2;
      applyTransform();
    }
  });

  lightboxImg.addEventListener("mousedown", (e) => {
    if (scale <= 1) return;
    e.preventDefault();
    isDragging = true;
    dragStartX = e.clientX - panX;
    dragStartY = e.clientY - panY;
    lightboxImg.classList.add("dragging");
  });

  window.addEventListener("mousemove", (e) => {
    if (!isDragging) return;
    panX = e.clientX - dragStartX;
    panY = e.clientY - dragStartY;
    applyTransform();
  });

  window.addEventListener("mouseup", () => {
    if (!isDragging) return;
    isDragging = false;
    lightboxImg.classList.remove("dragging");
  });

  // ========== 채팅창 열기 / 닫기 / 확장 ==========
  function openChat() {
    fab.classList.add("hidden");
    panel.classList.add("open");
    chatInput.focus();
  }

  function closeChat() {
    hidePreview();
    panel.classList.remove("open");
    panel.classList.remove("expanded");
    expandBtn.setAttribute("aria-label", "크게 보기");
    expandBtn.setAttribute("title", "크게 보기");
    fab.classList.remove("hidden");
  }

  function toggleExpand() {
    hidePreview();
    const isExpanded = panel.classList.toggle("expanded");
    expandBtn.setAttribute("aria-label", isExpanded ? "기본 크기로" : "크게 보기");
    expandBtn.setAttribute("title", isExpanded ? "기본 크기로" : "크게 보기");
  }

  fab.addEventListener("click", openChat);
  expandBtn.addEventListener("click", toggleExpand);
  closeBtn.addEventListener("click", closeChat);

  // Esc 우선순위: 라이트박스 닫기 -> 확장 축소 -> 채팅창 닫기
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (lightbox.classList.contains("open")) {
      closeLightbox();
    } else if (panel.classList.contains("open") && panel.classList.contains("expanded")) {
      toggleExpand();
    } else if (panel.classList.contains("open")) {
      closeChat();
    }
  });

  // ========== 타이핑 인디케이터 (점 3개 / 상태 문구 시 미니 스피너) ==========
  function addLoadingMessage() {
    const div = document.createElement("div");
    div.className = "msg bot loading-msg";
    div.innerHTML = `
      <div class="typing-dots" aria-label="답변 생성 중">
        <span></span><span></span><span></span>
      </div>
      <div class="loading-spinner" aria-hidden="true"></div>
      <span class="loading-status"></span>
    `;

    const statusEl = div.querySelector(".loading-status");
    messages.appendChild(div);
    messages.scrollTop = messages.scrollHeight;

    div.setStatus = (text) => {
      if (!text) {
        div.classList.remove("has-status");
        statusEl.textContent = "";
        statusEl.classList.remove("visible");
        return;
      }
      div.classList.add("has-status");
      statusEl.classList.remove("visible");
      void statusEl.offsetWidth;
      statusEl.textContent = text.replace(/\.{2,}$/, "").trim();
      statusEl.classList.add("visible");
      messages.scrollTop = messages.scrollHeight;
    };

    return div;
  }

  // 텍스트 말풍선 추가 함수
  function addMessage(text, role, sources = [], extraClass = "") {
    const div = document.createElement("div");
    div.className = `msg ${role}${extraClass ? " " + extraClass : ""}`;
    div.textContent = text;

    if (role === "bot" && sources.length > 0) {
      const srcBox = document.createElement("div");
      srcBox.className = "sources";
      sources.forEach((src) => {
        const a = document.createElement("a");
        a.href = src.url;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.textContent = `🔗 ${src.title}`;
        srcBox.appendChild(a);
      });
      div.appendChild(srcBox);
    }

    messages.appendChild(div);
    messages.scrollTop = messages.scrollHeight;
    return div;
  }

  // 이미지 전용 말풍선 추가 함수 (클릭 시 전체 화면 모달)
  function addImageMessage(imgUrl, altText = "공지 이미지") {
    const div = document.createElement("div");
    div.className = "msg bot image-msg";

    const img = document.createElement("img");
    img.src = imgUrl;
    img.alt = altText;
    img.addEventListener("click", () => openLightbox(imgUrl, altText));

    div.appendChild(img);
    messages.appendChild(div);
    messages.scrollTop = messages.scrollHeight;
    return div;
  }

  // 첨부파일 전용 말풍선 추가 함수
  function addAttachmentsMessage(attachments = []) {
    const div = document.createElement("div");
    div.className = "msg bot file-msg";

    const title = document.createElement("div");
    title.className = "file-msg-title";
    title.textContent = `첨부파일 ${attachments.length}개`;
    div.appendChild(title);

    const list = document.createElement("div");
    list.className = "file-list";

    attachments.forEach((file) => {
      const a = document.createElement("a");
      a.className = "file-item";
      a.href = file.url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.setAttribute("download", file.name || "");

      const extMatch = (file.name || "").split(".");
      const ext = extMatch.length > 1 ? extMatch.pop().toLowerCase() : "file";
      const badge = document.createElement("span");
      badge.className = `file-badge ${ext}`;
      badge.textContent = ext.toUpperCase().slice(0, 4);

      const info = document.createElement("div");
      info.className = "file-info";

      const name = document.createElement("div");
      name.className = "file-name";
      name.textContent = file.name || "첨부파일";
      name.title = file.name || "";

      info.appendChild(name);

      if (file.size) {
        const size = document.createElement("div");
        size.className = "file-size";
        size.textContent = file.size;
        info.appendChild(size);
      }

      const iconWrap = document.createElement("span");
      iconWrap.innerHTML = `
        <svg class="file-dl-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
          <polyline points="7 10 12 15 17 10"></polyline>
          <line x1="12" y1="15" x2="12" y2="3"></line>
        </svg>
      `;

      a.appendChild(badge);
      a.appendChild(info);
      a.appendChild(iconWrap.firstElementChild);
      list.appendChild(a);
    });

    div.appendChild(list);
    messages.appendChild(div);
    messages.scrollTop = messages.scrollHeight;
    return div;
  }

  // 단건 공지 상세 순차 출력 (signal로 정지 시 즉시 중단)
  async function renderNoticeDetail(notice, showIntro = true, signal) {
    if (showIntro && notice.intro) {
      addMessage(notice.intro, "bot");
      await delay(600, signal);
    }
    if (notice.image_url) {
      addImageMessage(notice.image_url, notice.title || "공지 이미지");
      await delay(600, signal);
    }
    addMessage(notice.answer, "bot", notice.sources || []);

    if (notice.attachments && notice.attachments.length > 0) {
      await delay(600, signal);
      addAttachmentsMessage(notice.attachments);
    }
  }

  // 여러 공지 리스트 카드 말풍선 추가 함수 (숫자 없음 + 1초 호버 미리보기)
  function addNoticeListMessage(notices = []) {
    const div = document.createElement("div");
    div.className = "msg bot list-msg";

    const title = document.createElement("div");
    title.className = "list-msg-title";
    title.textContent = `검색된 공지 ${notices.length}건 · 눌러서 상세 보기`;
    div.appendChild(title);

    const list = document.createElement("div");
    list.className = "notice-list";

    notices.forEach((notice) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "notice-item";
      btn.disabled = isBusy;

      const info = document.createElement("div");
      info.className = "notice-info";

      const itemTitle = document.createElement("div");
      itemTitle.className = "notice-item-title";
      itemTitle.textContent = notice.title || "제목 없음";
      info.appendChild(itemTitle);

      if (notice.date) {
        const date = document.createElement("div");
        date.className = "notice-item-date";
        date.textContent = notice.date;
        info.appendChild(date);
      }

      const arrowWrap = document.createElement("span");
      arrowWrap.innerHTML = `
        <svg class="notice-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="9 18 15 12 9 6"></polyline>
        </svg>
      `;

      btn.appendChild(info);
      btn.appendChild(arrowWrap.firstElementChild);

      btn.addEventListener("mouseenter", () => {
        if (isBusy) return;
        hidePreview();
        previewTimer = setTimeout(() => {
          showPreview(notice, btn);
        }, 1000);
      });

      btn.addEventListener("mouseleave", hidePreview);

      btn.addEventListener("click", async () => {
        if (isBusy) return;
        hidePreview();
        const controller = new AbortController();
        activeController = controller;
        setBusy(true);
        try {
          addMessage(notice.title || "공지 선택", "user");
          await delay(300, controller.signal);
          await renderNoticeDetail(notice, false, controller.signal);
        } catch (err) {
          if (err.name === "AbortError") {
            addMessage("답변 생성을 중단했습니다.", "bot", [], "stopped-msg");
          }
        } finally {
          if (activeController === controller) activeController = null;
          setBusy(false);
        }
      });

      list.appendChild(btn);
    });

    div.appendChild(list);
    messages.appendChild(div);
    messages.scrollTop = messages.scrollHeight;
    return div;
  }

  // 5. 백엔드 API 호출 (onStatus 콜백 + AbortSignal 지원)
  async function askBackend(question, onStatus, signal) {
    /*
    // 실제 FastAPI 연동 시 signal을 함께 넘기면 정지 버튼으로 fetch도 즉시 취소됩니다.
    const res = await fetch("https://팀-백엔드-주소/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question }),
      signal,
    });
    const data = await res.json();
    return data;
    */

    // 테스트용 0: "오래 걸리는 질문" → 점 3개 먼저 보이다가 에이전트 단계(State) 표시
    if (question.includes("오래 걸리는 질문")) {
      await delay(1000, signal);

      const steps = [
        { text: "질문 의도를 분석하는 중", ms: 1300 },
        { text: "학교 공지사항 DB 검색 중", ms: 1500 },
        { text: "관련 규정 및 첨부파일 확인 중", ms: 1500 },
        { text: "근거 기반으로 답변 정리 중", ms: 1300 },
      ];
      for (const step of steps) {
        onStatus?.(step.text);
        await delay(step.ms, signal);
      }
      return {
        intro: null,
        image_url: null,
        answer:
          "오래 걸리는 질문 테스트가 완료되었습니다!\n실제 연동 시에는 에이전트의 각 노드(분석·검색·검증·생성)가 끝날 때마다 상태 문구가 실시간으로 바뀝니다.",
        sources: [
          { title: "한국항공대학교 홈페이지", url: "https://www.kau.ac.kr" },
        ],
        attachments: [],
      };
    }

    await delay(900, signal);

    // 테스트용 1: "챗봇 관련 공지를 찾아줘" → 1건 (바로 상세 출력)
    if (question.includes("챗봇") && question.includes("공지")) {
      return {
        notices: [
          {
            intro: "요청하신 내용을 찾았어요!",
            title: "[AI 교육 혁신 TF] 한국항공대학교 캠퍼스 챗봇 개발 공모전 안내",
            date: "2026.12.20",
            image_url: "./kau_bg.png",
            answer:
              "[AI 교육 혁신 TF] 한국항공대학교 캠퍼스 챗봇 개발 공모전 안내\n" +
              "• 예선 제출 마감: 2027.01.10 자정\n" +
              "• 제출물: 중간 보고서, 참가서약서, 프로토타입, 발표 영상, 소스코드\n" +
              "• 본선 제출 마감: 2027.01.31 자정",
            sources: [
              { title: "공지사항 원문 보러가기", url: "https://www.kau.ac.kr" },
            ],
            attachments: [
              { name: "2027_공모전_참가서약서_및_동의서.hwp", url: "https://www.kau.ac.kr", size: "48KB" },
              { name: "중간보고서_작성_가이드라인.pdf", url: "https://www.kau.ac.kr", size: "1.2MB" },
            ],
          },
        ],
      };
    }

    // 테스트용 2: "AI 관련 공지를 찾아줘" 등 "공지"만 포함 → 여러 건 (리스트 카드)
    if (question.includes("공지")) {
      return {
        intro: "관련 공지 3건을 찾았어요! 궁금한 공지를 눌러보세요.",
        notices: [
          {
            title: "[AI 교육 혁신 TF] 한국항공대학교 캠퍼스 챗봇 개발 공모전 안내",
            date: "2026.12.20",
            image_url: "./kau_bg.png",
            answer:
              "[AI 교육 혁신 TF] 한국항공대학교 캠퍼스 챗봇 개발 공모전 안내\n" +
              "• 예선 제출 마감: 2027.01.10 자정\n" +
              "• 제출물: 중간 보고서, 참가서약서, 프로토타입, 발표 영상, 소스코드\n" +
              "• 본선 제출 마감: 2027.01.31 자정",
            sources: [
              { title: "공지사항 원문 보러가기", url: "https://www.kau.ac.kr" },
            ],
            attachments: [
              { name: "2027_공모전_참가서약서_및_동의서.hwp", url: "https://www.kau.ac.kr", size: "48KB" },
              { name: "중간보고서_작성_가이드라인.pdf", url: "https://www.kau.ac.kr", size: "1.2MB" },
            ],
          },
          {
            title: "2026학년도 동계 AI·SW 집중 부트캠프 참가자 모집",
            date: "2026.12.15",
            image_url: null,
            answer:
              "2026학년도 동계 AI·SW 집중 부트캠프 참가자 모집 안내\n" +
              "• 운영 기간: 2027.01.18 ~ 2027.01.29\n" +
              "• 대상: 재학생 전체 (선착순 40명)\n" +
              "• 혜택: 수료증 발급 및 비교과 마일리지 지급",
            sources: [
              { title: "공지사항 원문 보러가기", url: "https://www.kau.ac.kr" },
            ],
            attachments: [
              { name: "동계_부트캠프_커리큘럼.pdf", url: "https://www.kau.ac.kr", size: "850KB" },
            ],
          },
          {
            title: "겨울방학 생성형 AI 활용 특강 신청 안내",
            date: "2026.12.10",
            image_url: null,
            answer:
              "겨울방학 생성형 AI 활용 특강 신청 안내\n" +
              "• 일시: 2027.01.14(목) 14:00 ~ 17:00\n" +
              "• 장소: 온라인(Zoom) 진행\n" +
              "• 신청: 학교 비교과 시스템에서 사전 신청",
            sources: [
              { title: "공지사항 원문 보러가기", url: "https://www.kau.ac.kr" },
            ],
            attachments: [],
          },
        ],
      };
    }

    // 그 외 질문 기본 테스트 응답
    return {
      intro: null,
      image_url: null,
      answer: `"${question}"에 대한 테스트 답변입니다.\n백엔드 API가 연결되면 여기에 실제 RAG 답변이 들어옵니다.`,
      sources: [
        { title: "한국항공대학교 홈페이지", url: "https://www.kau.ac.kr" },
      ],
      attachments: [],
    };
  }

  // 6. 질문 전송 / 정지 처리
  async function submitQuestion() {
    if (isBusy) return;

    const question = chatInput.value.trim();
    if (!question) return;

    removeQuickChips();
    addMessage(question, "user");
    chatInput.value = "";

    const controller = new AbortController();
    activeController = controller;
    setBusy(true);

    const loadingMsg = addLoadingMessage();
    try {
      const result = await askBackend(
        question,
        (statusText) => {
          loadingMsg.setStatus(statusText);
        },
        controller.signal
      );
      loadingMsg.remove();

      if (Array.isArray(result.notices) && result.notices.length > 0) {
        if (result.notices.length === 1) {
          await renderNoticeDetail(result.notices[0], true, controller.signal);
        } else {
          if (result.intro) {
            addMessage(result.intro, "bot");
            await delay(600, controller.signal);
          }
          addNoticeListMessage(result.notices);
        }
        return;
      }

      await renderNoticeDetail(result, true, controller.signal);
    } catch (err) {
      loadingMsg.remove();
      if (err.name === "AbortError") {
        addMessage("답변 생성을 중단했습니다.", "bot", [], "stopped-msg");
      } else {
        addMessage("서버 연결에 실패했습니다. 잠시 후 다시 시도해 주세요.", "bot");
      }
    } finally {
      if (activeController === controller) activeController = null;
      setBusy(false);
    }
  }

  // 엔터 제출: 생성 중에는 전송되지 않음
  chatForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (isBusy) return;
    submitQuestion();
  });

  // 버튼 클릭: 기본은 전송, 생성 중에는 정지
  sendBtn.addEventListener("click", () => {
    if (isBusy) {
      stopGeneration();
    } else {
      submitQuestion();
    }
  });
})();
