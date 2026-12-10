/* 汎用デジタル教科書・学習支援プラットフォーム v3 (Vanilla JS / ビルド不要版)
 * 主な改善点:
 * 1. 3重パームガード（ペンホバー＆0.65秒クールダウン遮断・手のひら接触面積フィルタ・デッドゾーン制御）
 * 2. 3段階ロック切替（ペン専用モード / 画面完全ロックモード / 指描き許可モード）
 * 3. touch-action: none 固定 + 指ドラッグスクロール/2本指ピンチ分離によりペン1点途切れを完全解消
 * 4. PDF連続スクロール（縦・横切替）＋ 仮想遅延レンダリング ＋ 上部独立ペンバー ＋ PWA対応
 */
(() => {
  'use strict';

  // =========================================================================
  // 1. 定数・内蔵サンプルパック（全商情報処理検定1級）
  // =========================================================================
  const DB_NAME = 'DigitalTextbookVanillaDB';
  const DB_VERSION = 1;
  const STORE_PDFS = 'pdfs';
  const STORE_BOOKS = 'books';
  const STORE_USER = 'userData';
  const MAX_UNDO_STEPS = 60;

  const PRESET_COLORS = ['#111827', '#ef4444', '#2563eb', '#16a34a', '#9333ea'];

  const DEFAULT_LAYERS = [
    { id: 'layer_1', name: 'レイヤー1：1周目演習', visible: true, locked: false },
    { id: 'layer_2', name: 'レイヤー2：2周目解き直し', visible: true, locked: false },
    { id: 'layer_3', name: 'レイヤー3：解説・授業メモ', visible: true, locked: false },
  ];

  const BUILTIN_ZENSHO_PACK = {
    meta: {
      title: '全商情報処理検定模擬試験問題集 プログラミング1級（標準パック）',
      subject: '情報処理',
      author: 'デジタル教科書標準テンプレート',
      version: '2.0.0',
    },
    toc: [
      { title: '用語解説：ハード・ソフト', page: 3 },
      { title: '用語解説：通信ネットワーク', page: 10 },
      { title: '用語解説：情報モラル・セキュリティ', page: 16 },
      { title: '計算問題トレーニング', page: 18 },
      { title: 'プログラミング部門関連知識', page: 20 },
      { title: '流れ図の確認（6題）', page: 28 },
      { title: 'マクロ言語の確認（7題）', page: 36 },
      { title: '第1回 模擬試験問題', page: 48 },
      { title: '第2回 模擬試験問題', page: 58 },
      { title: '第3回 模擬試験問題', page: 68 },
      { title: '第73回 検定試験問題', page: 169 },
    ],
    flashcards: [
      {
        id: 'fc-hs-01',
        front: 'ウォータフォールモデル',
        back: '要件定義→外部設計→内部設計→プログラム設計→プログラミング→テストの工程に分割し、原則として前の工程に戻らず進める開発モデル。',
        page: 3,
        category: 'ハードウェア・ソフトウェア',
      },
      {
        id: 'fc-hs-02',
        front: 'ホワイトボックステストとブラックボックステストの違い',
        back: 'ブラックボックス：内部構造を考慮せず仕様書通りの入出力を確認。\nホワイトボックス：プログラムの内部構造や処理の流れに着目して確認するテスト。',
        page: 4,
        category: 'ハードウェア・ソフトウェア',
      },
      {
        id: 'fc-hs-03',
        front: 'RASISの5項目とそれぞれの意味',
        back: 'R:信頼性(故障が少ない)、A:可用性(稼働率が高い)、S:保守性(修復時間が短い)、I:完全性(データ整合性)、S:安全性(機密性・不正防止)。',
        page: 5,
        category: 'ハードウェア・ソフトウェア',
      },
      {
        id: 'fc-hs-04',
        front: '稼働率の公式（MTBFとMTTR）',
        back: '稼働率 ＝ MTBF ÷ (MTBF ＋ MTTR)\n※MTBF＝稼働時間合計÷故障回数、MTTR＝修理時間合計÷故障回数（単位を揃えて計算）。',
        page: 5,
        category: 'ハードウェア・ソフトウェア',
      },
      {
        id: 'fc-hs-05',
        front: 'フェールセーフ・フェールソフト・フールプルーフの違い',
        back: 'フェールセーフ：障害時に安全側へ停止し被害最小化。\nフェールソフト：正常部分だけで稼働継続。\nフールプルーフ：誤操作しても安全性を保持。',
        page: 6,
        category: 'ハードウェア・ソフトウェア',
      },
      {
        id: 'fc-hs-06',
        front: 'RAID 0（ストライピング）と RAID 1（ミラーリング）',
        back: 'RAID 0(ストライピング)：複数HDDへ分散書込し処理速度向上（信頼性は上がらない）。\nRAID 1(ミラーリング)：複数HDDへ同一データ書込し信頼性向上。',
        page: 6,
        category: 'ハードウェア・ソフトウェア',
      },
      {
        id: 'fc-nw-01',
        front: 'OSI参照モデルの7階層（下位から上位へ）',
        back: '1:物理層 → 2:データリンク層 → 3:ネットワーク層 → 4:トランスポート層 → 5:セッション層 → 6:プレゼンテーション層 → 7:応用層。',
        page: 10,
        category: '通信ネットワーク',
      },
      {
        id: 'fc-nw-02',
        front: 'POP・IMAP・SMTPの役割',
        back: 'POP：メールサーバから端末へ受信。\nIMAP：サーバ上でメール管理（複数端末閲覧可）。\nSMTP：メール送信・サーバ間転送。',
        page: 10,
        category: '通信ネットワーク',
      },
      {
        id: 'fc-nw-03',
        front: 'NAT・DMZ・DNS・VPNの役割',
        back: 'NAT：グローバルIPとプライベートIPの相互変換。\nDMZ：外部・内部から隔離された非武装地帯。\nDNS：ドメイン名とIPの相互変換。\nVPN：インターネット上の仮想専用線。',
        page: 12,
        category: '通信ネットワーク',
      },
      {
        id: 'fc-sec-01',
        front: '共通鍵暗号方式と公開鍵暗号方式',
        back: '共通鍵：暗号化と復号に同じ秘密鍵を使用。\n公開鍵：暗号化に公開鍵、復号に秘密鍵を使用（異なる鍵を使う）。',
        page: 16,
        category: '情報モラル・セキュリティ',
      },
      {
        id: 'fc-sec-02',
        front: 'SQLインジェクションとクロスサイトスクリプティング（XSS）',
        back: 'SQLインジェクション：Webアプリの脆弱性から不当なSQL文を実行させDBを不正閲覧・改ざん。\nXSS：掲示板等に罠を仕掛け偽サイトへ誘導する攻撃。',
        page: 16,
        category: '情報モラル・セキュリティ',
      },
      {
        id: 'fc-pg-01',
        front: '情報落ち・桁落ち・丸め誤差の違い',
        back: '情報落ち：絶対値の大小差が極端な加減算で小さい数が無視される。\n桁落ち：結果が0に極端に近づき有効数字が減る。\n丸め誤差：四捨五入・切捨て等による誤差。',
        page: 22,
        category: 'プログラミング関連知識',
      },
      {
        id: 'fc-pg-02',
        front: 'キュー（FIFO）とスタック（LIFO）',
        back: 'キュー：先入れ先出し方式（末尾に追加、先頭から取出）。\nスタック：後入れ先出し方式（末尾に追加、末尾から取出）。',
        page: 23,
        category: 'プログラミング関連知識',
      },
      {
        id: 'fc-pg-03',
        front: '再帰・再配置・再入・再使用（プログラムの4特性）',
        back: 'リカーシブ(再帰)：自分自身を呼出可。\nリロケータブル(再配置)：主記憶のどのアドレスでも実行可。\nリエントラント(再入)：複数タスクが同時共有可。\nリユーザブル(再使用)：再ロード不要で再実行可。',
        page: 24,
        category: 'プログラミング関連知識',
      },
      {
        id: 'fc-pg-04',
        front: 'トップダウンテスト（スタブ）とボトムアップテスト（ドライバ）',
        back: 'トップダウン：上位モジュールからテスト（未完成の下位代用＝スタブ）。\nボトムアップ：最下位モジュールからテスト（未完成の上位代用＝ドライバ）。',
        page: 24,
        category: 'プログラミング関連知識',
      },
    ],
    generators: [
      {
        id: 'gen-manmonth-01',
        category: '開発工数計算',
        title: '共同作業の所要日数',
        page: 4,
        template: 'Aさん一人では ${aDays} 日間、Bさん一人では ${bDays} 日間かかる作業があります。二人で共同作業したとき、終了までに要する日数は何日間ですか？（端数切上げで整数日）',
        variables: {
          aDays: { min: 6, max: 20, choices: [6, 8, 10, 12, 15, 20] },
          bDays: { min: 6, max: 24, choices: [8, 10, 12, 15, 20, 24] },
        },
        formula: 'Math.ceil(1 / (1 / aDays + 1 / bDays))',
        answerUnit: '日間',
        explanationTemplate: '1日の作業量は A=1/${aDays}、B=1/${bDays}。\n所要日数 = 1 ÷ (1/${aDays} + 1/${bDays}) = ${roundTo(1 / (1/aDays + 1/bDays), 2)}日 → 切り上げて ${answer}日間。',
      },
      {
        id: 'gen-avail-01',
        category: 'システム稼働率計算',
        title: '並列システムの合成稼働率',
        page: 6,
        template: '装置Aの稼働率が ${rA}、装置Bの稼働率が ${rB} のとき、2つの装置を並列接続したシステム全体の稼働率を小数第3位まで求めなさい。',
        variables: {
          rA: { min: 0.7, max: 0.95, choices: [0.7, 0.8, 0.85, 0.9, 0.95] },
          rB: { min: 0.7, max: 0.95, choices: [0.75, 0.8, 0.85, 0.9, 0.95] },
        },
        formula: 'roundTo(1 - (1 - rA) * (1 - rB), 3)',
        answerUnit: '',
        explanationTemplate: '並列稼働率 = 1 - (1 - ${rA}) × (1 - ${rB})\n= 1 - ${roundTo((1 - rA) * (1 - rB), 4)} = ${answer}',
      },
      {
        id: 'gen-storage-01',
        category: '記憶容量計算',
        title: '圧縮画像の記憶容量（MB）',
        page: 7,
        template: '解像度 ${w} × ${h} ピクセル、24ビットカラーの画像を ${comp}% に圧縮したとき、${count} 枚分の記憶容量は何MBですか？（1MB = 10^6 B）',
        variables: {
          w: { min: 1000, max: 3000, choices: [1000, 1500, 2000, 2500, 3000] },
          h: { min: 1000, max: 2000, choices: [1000, 1200, 1600, 2000] },
          comp: { min: 40, max: 80, step: 10 },
          count: { min: 5, max: 20, step: 5 },
        },
        formula: 'roundTo((w * h * 24 / 8) * (comp / 100) * count / 1000000, 2)',
        answerUnit: 'MB',
        explanationTemplate: '1枚あたり = ${w} × ${h} × 3バイト × ${comp/100} = ${w * h * 3 * comp / 100} B。\n${count}枚分を 10^6 で割ると ${answer} MB。',
      },
      {
        id: 'gen-network-01',
        category: '通信速度・伝送効率',
        title: '伝送効率を考慮した転送時間',
        page: 12,
        template: '通信速度が ${speed} Mbps、伝送効率が ${eff}% の回線で、${sizeMB} MBのデータを転送するのにかかる時間（秒）を求めなさい。（1MB = 10^6 B）',
        variables: {
          speed: { min: 50, max: 200, choices: [50, 100, 120, 150, 200] },
          eff: { min: 50, max: 80, choices: [50, 60, 80] },
          sizeMB: { min: 30, max: 300, choices: [30, 60, 120, 150, 240, 300] },
        },
        formula: 'roundTo((sizeMB * 8) / (speed * (eff / 100)), 2)',
        answerUnit: '秒',
        explanationTemplate: 'データ量 = ${sizeMB} × 8 = ${sizeMB * 8} Mb。\n実効速度 = ${speed} × ${eff/100} = ${speed * eff / 100} Mbps。\n転送時間 = ${sizeMB * 8} ÷ ${speed * eff / 100} = ${answer} 秒。',
      },
      {
        id: 'gen-radix-01',
        category: '基数変換・数値表現',
        title: '10進数から16進数への基数変換',
        page: 20,
        template: '10進数の ${dec} を16進数に基数変換しなさい。（英字は大文字で入力）',
        variables: {
          dec: { min: 40, max: 255, step: 1 },
        },
        formula: 'toHex(dec)',
        answerUnit: '(16)',
        explanationTemplate: '${dec} ÷ 16 = 商 ${Math.floor(dec / 16)}、余り ${dec % 16}。\n16進数対応表(10=A〜15=F)より、答えは ${answer}。',
      },
      {
        id: 'gen-twoscomp-01',
        category: '基数変換・数値表現',
        title: '負の数の8ビット2の補数表現',
        page: 21,
        template: '10進数の -${absVal} を8ビットの2の補数形式（2進数8桁）で表しなさい。',
        variables: {
          absVal: { min: 10, max: 120, step: 2 },
        },
        formula: 'negToTwosComp8(absVal)',
        answerUnit: '(2)',
        explanationTemplate: '+${absVal} の8ビット2進数 = ${toBin(absVal, 8)}。\nビット反転(1の補数) → ${onesComp8(absVal)}。\n+1(2の補数) → ${answer}。',
      },
    ],
    shuffleQuestions: [
      {
        id: 'shuf-flow-01',
        category: '流れ図（二分探索）',
        title: '二分探索の下限値更新',
        page: 31,
        prompt: '昇順に並んだ配列 Hsc(0)〜Hsc(19) を二分探索するとき、探索値 Sc が中央要素 Hsc(m) より大きい場合（Sc > Hsc(m)）、下限値 Ka をどう更新するか？',
        codeSnippet: 'ループ2: Sc ≠ Hsc(m) かつ Ka ≦ Jo の間\n  IF Sc > Hsc(m) THEN\n    [ 空欄 ]\n  ELSE\n    m - 1 → Jo\n  END IF\n  (Ka + Jo) ÷ 2 → m',
        options: ['m + 1 → Ka', 'm - 1 → Ka', 'm → Ka', 'm + 1 → Jo'],
        correctAnswer: 'm + 1 → Ka',
        explanation: 'Sc > Hsc(m) の場合、目的のデータは中央より後半にあるため下限値 Ka を m + 1 に更新します。',
      },
      {
        id: 'shuf-vba-01',
        category: 'VBAマクロ（文字列操作）',
        title: '8桁受注コードからの文字列抽出',
        page: 36,
        prompt: '8桁の受注コード Kode（例：KY378204）から「左から6桁目の1文字（販売区分）」を取り出して数値化したい。空欄に入る式はどれか？',
        codeSnippet: 'Kub = Val( [ 空欄 ] )',
        options: ['Mid(Kode, 6, 1)', 'Left(Kode, 6)', 'Right(Kode, 6)', 'Len(Kode, 6, 1)'],
        correctAnswer: 'Mid(Kode, 6, 1)',
        explanation: '文字列の途中から指定文字数を切り出すには Mid(文字列, 開始位置, 文字数) を使用します。',
      },
      {
        id: 'shuf-vba-02',
        category: 'VBAマクロ（バブルソート）',
        title: '隣接要素の比較と交換（昇順）',
        page: 43,
        prompt: '配列 Jikan(1)〜Jikan(Cnt) を昇順にバブルソートする際、後ろから確定させる外ループ i に対して内ループ j と比較対象 k の設定として適切なのは？',
        codeSnippet: 'For i = Cnt - 1 To 1 Step -1\n  For j = 1 To i\n    [ 空欄 ]\n    If Jikan(j) > Jikan(k) Then ...',
        options: ['k = j + 1', 'k = j - 1', 'k = i + 1', 'k = 1'],
        correctAnswer: 'k = j + 1',
        explanation: 'バブルソートは隣り合う要素 j と j+1 を比較交換するため、k = j + 1 を設定します。',
      },
      {
        id: 'shuf-flow-02',
        category: '流れ図（順位付け）',
        title: '未整列データの順位付け初期化',
        page: 33,
        prompt: '未整列データ5件に対して全比較法で販売台数の多い順に順位を付ける。比較ループの前に順位配列 Hjn(n) に設定すべき初期値は？',
        codeSnippet: 'ループ1: n は 0 から 1 ずつ増やして n ≦ 4 の間\n  データを読む\n  [ 空欄 ]',
        options: ['1 → Hjn(n)', '0 → Hjn(n)', 'n → Hjn(n)', '5 → Hjn(n)'],
        correctAnswer: '1 → Hjn(n)',
        explanation: '全員を暫定1位として初期化し、自分より販売台数が多い相手が見つかるたびに順位を+1します。',
      },
    ],
    cbtExams: [
      {
        examId: 'cbt-mock-01',
        title: '第1回 模擬試験（大問1〜3 知識・計算編）',
        startPage: 48,
        timeLimitMinutes: 60,
        questions: [
          { no: 1, label: '【1】-1', category: 'ハードウェア・ソフトウェア', answer: 'イ', explanation: '処理要求を出し終えてから出力開始までの時間＝レスポンスタイム。', refPage: 48 },
          { no: 2, label: '【1】-2', category: 'ハードウェア・ソフトウェア', answer: 'ア', explanation: '個々のプログラム単位のテスト＝単体テスト。', refPage: 48 },
          { no: 3, label: '【1】-3', category: 'ハードウェア・ソフトウェア', answer: 'シ', explanation: 'アルゴリズムや入出力データ等を詳細設計する工程＝内部設計。', refPage: 48 },
          { no: 4, label: '【1】-4', category: 'プログラミング関連知識', answer: 'ウ', explanation: '処理や操作の対象となるもの＝オブジェクト。', refPage: 48 },
          { no: 5, label: '【1】-5', category: 'ハードウェア・ソフトウェア', answer: 'ク', explanation: '内部構造や処理の流れに着目したテスト＝ホワイトボックステスト。', refPage: 48 },
          { no: 6, label: '【2】-1', category: 'プログラミング関連知識', answer: 'カ', explanation: 'リカーシブ＝再帰呼出ししても正しく実行できる性質。', refPage: 48 },
          { no: 7, label: '【2】-2', category: '通信ネットワーク', answer: 'イ', explanation: 'POP＝メールボックスから電子メールを受信するプロトコル。', refPage: 48 },
          { no: 8, label: '【2】-3', category: '通信ネットワーク', answer: 'キ', explanation: 'ルータ＝異なるネットワークを接続し経路選択機能を備える機器。', refPage: 48 },
          { no: 9, label: '【2】-4', category: '通信ネットワーク', answer: 'ケ', explanation: 'ホストアドレス＝同一ネットワーク内で個々の機器を識別する部分。', refPage: 48 },
          { no: 10, label: '【2】-5', category: '通信ネットワーク', answer: 'ウ', explanation: 'MIME＝マルチメディアデータをメール送受信するための規格。', refPage: 48 },
          { no: 11, label: '【3】-1', category: '計算・基数変換', choices: ['ア', 'イ', 'ウ'], answer: 'イ', explanation: 'C(12)×16 + 7 = 199。', refPage: 49 },
          { no: 12, label: '【3】-2', category: 'ハードウェア・ソフトウェア', choices: ['ア', 'イ', 'ウ'], answer: 'ア', explanation: '障害や故障自体を回避しようとする考え方＝フォールトアボイダンス。', refPage: 49 },
          { no: 13, label: '【3】-3', category: 'プログラミング関連知識', choices: ['ア', 'イ', 'ウ'], answer: 'ア', explanation: '入力が1と1のときだけ1を出力＝AND回路。', refPage: 49 },
          { no: 14, label: '【3】-4', category: '情報モラル・セキュリティ', choices: ['ア', 'イ', 'ウ'], answer: 'ウ', explanation: '想定外のSQL文を実行させる攻撃＝SQLインジェクション。', refPage: 49 },
          { no: 15, label: '【3】-5', category: '計算・基数変換', choices: ['ア', 'イ', 'ウ'], answer: 'イ', explanation: '20MB×8=160Mb。160÷2.5秒=64Mbps。64÷100=64%（約60%）。', refPage: 49 },
        ],
      },
    ],
  };

  // =========================================================================
  // 2. アプリケーション状態
  // =========================================================================
  const state = {
    books: [],
    activeBook: null,
    pdfDoc: null,
    currentPage: 1,
    scale: 1.15,
    scrollDirection: 'vertical', // 'vertical' | 'horizontal'
    basePageWidth: 612,
    basePageHeight: 792,
    pageSlots: new Map(), // pageNum -> { card, pdfCanvas, inkCanvas, width, height, renderedScale, rendering }

    userData: null,
    activeLayerId: 'layer_1',
    activeTab: 'flashcards',
    drawerOpen: true,
    drawerFloating: false,

    pen: {
      tool: 'pen',
      color: '#111827',
      penWidth: 2.5,
      highlighterWidth: 18,
      highlighterMode: 'straight',
      shapePreset: 'line',
      longPressSnap: true,
      palmRejection: true,
      palmMode: 'pen', // 'pen' (3重パームガード) | 'lock' (画面完全固定) | 'off' (指描き可)
      memoryHideMode: false,
    },

    // 描画中のリアルタイム状態（どのページ上でもそのまま書ける）
    drawingPage: null,
    activePointerId: null,
    activeStroke: null,
    longPressTimer: null,
    lastMovePos: null,
    lassoPoly: [],
    selectedPage: null,
    selectedStrokeIds: [],
    draggingSelection: false,
    dragStart: null,
    snipRect: null,
    revealedMemoryIds: new Set(),

    // 3重パームガード＆指スクロール／2本指ピンチズーム管理
    penHovering: false,
    lastPenActiveTime: 0,
    activeTouches: new Map(), // pointerId -> { x, y, startX, startY }
    touchPanOrigin: null,
    touchPanLast: null,
    touchPanActivated: false,
    pinchStartDist: null,
    pinchStartScale: 1.15,
    pinchActivated: false,

    // Undo / Redo スタック（ページ別）
    undoStacks: {},
    redoStacks: {},

    // 単語タブ状態
    fcMode: 'flashcard',
    fcCategory: 'ALL',
    fcNearPage: false,
    fcIdx: 0,
    fcFlipped: false,
    fcQuizChoice: null,
    fcQuizOptionsCache: {},
    pendingSnip: null,

    // 問題生成タブ状態
    genMode: 'calc',
    selectedGenId: '',
    currentProblem: null,
    shufWeakOnly: false,
    shufIdx: 0,
    shufSelectedOpt: null,
    shufOptionsCache: {},
    padColor: '#1e293b',
    padDrawing: false,

    // CBTタブ状態
    cbtView: 'exam',
    selectedExamId: '',
    examRunning: false,
    examRemainingSec: 3600,
    examTimerId: null,
    examAnswers: {},
    examFlagged: new Set(),
    examGradedResult: null,
  };

  const $ = (id) => document.getElementById(id);

  // =========================================================================
  // 3. IndexedDB 永続化ラッパー
  // =========================================================================
  function openDB() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_PDFS)) db.createObjectStore(STORE_PDFS, { keyPath: 'bookHash' });
        if (!db.objectStoreNames.contains(STORE_BOOKS)) db.createObjectStore(STORE_BOOKS, { keyPath: 'bookHash' });
        if (!db.objectStoreNames.contains(STORE_USER)) db.createObjectStore(STORE_USER, { keyPath: 'bookHash' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function dbPut(storeName, value) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).put(value);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async function dbGet(storeName, key) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }

  async function dbGetAll(storeName) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }

  async function dbDeleteBook(bookHash) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction([STORE_PDFS, STORE_BOOKS, STORE_USER], 'readwrite');
      tx.objectStore(STORE_PDFS).delete(bookHash);
      tx.objectStore(STORE_BOOKS).delete(bookHash);
      tx.objectStore(STORE_USER).delete(bookHash);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  function createEmptyUserData(bookHash) {
    return {
      bookHash,
      layers: DEFAULT_LAYERS.map((l) => ({ ...l })),
      strokes: {},
      customColors: [],
      customFlashcards: [],
      cardProgress: {},
      examHistory: [],
      wrongShuffleIds: [],
      pack: null,
    };
  }

  async function persistUserData() {
    if (!state.userData) return;
    try {
      await dbPut(STORE_USER, state.userData);
    } catch (e) {
      console.error('IndexedDB保存エラー:', e);
    }
  }

  async function computeSha256(buffer) {
    if (window.crypto && window.crypto.subtle) {
      const hashBuf = await crypto.subtle.digest('SHA-256', buffer);
      return Array.from(new Uint8Array(hashBuf))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
    const view = new Uint8Array(buffer);
    let h1 = 0xdeadbeef;
    let h2 = 0x41c6ce57;
    const step = Math.max(1, Math.floor(view.length / 4096));
    for (let i = 0; i < view.length; i += step) {
      h1 = Math.imul(h1 ^ view[i], 2654435761);
      h2 = Math.imul(h2 ^ view[i], 1597334677);
    }
    return (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0') + view.length.toString(16);
  }

  // =========================================================================
  // 4. 幾何学ユーティリティ（長押しスナップ・図形生成・部分消去・投げ縄）
  // =========================================================================
  function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

  function pointToSegDist(p, a, b) {
    const l2 = (b.x - a.x) ** 2 + (b.y - a.y) ** 2;
    if (l2 === 0) return dist(p, a);
    let t = ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / l2;
    t = Math.max(0, Math.min(1, t));
    return dist(p, { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) });
  }

  function snapFreehandToShape(points) {
    if (points.length < 4) return { points, snapped: false };
    const start = points[0];
    const end = points[points.length - 1];
    let totalLen = 0;
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
      if (i > 0) totalLen += dist(points[i - 1], p);
    }
    const directDist = dist(start, end);
    const diag = Math.hypot(maxX - minX, maxY - minY);
    if (diag < 0.01) return { points, snapped: false };

    let maxDev = 0;
    for (const p of points) {
      const d = pointToSegDist(p, start, end);
      if (d > maxDev) maxDev = d;
    }
    if (directDist > 0.015 && maxDev / directDist < 0.14 && totalLen / directDist < 1.25) {
      return { points: [start, end], shapeType: 'line', snapped: true };
    }

    if (directDist / diag < 0.35 && totalLen > diag * 2.1) {
      const cx = (minX + maxX) / 2;
      const cy = (minY + maxY) / 2;
      const rx = Math.max(0.005, (maxX - minX) / 2);
      const ry = Math.max(0.005, (maxY - minY) / 2);
      let ellipseErr = 0;
      let rectErr = 0;
      for (const p of points) {
        ellipseErr += Math.abs(Math.hypot((p.x - cx) / rx, (p.y - cy) / ry) - 1);
        const dxEdge = Math.min(Math.abs(p.x - minX), Math.abs(p.x - maxX)) / rx;
        const dyEdge = Math.min(Math.abs(p.y - minY), Math.abs(p.y - maxY)) / ry;
        rectErr += Math.min(dxEdge, dyEdge);
      }
      if (ellipseErr / points.length < rectErr / points.length && ellipseErr / points.length < 0.25) {
        const pts = [];
        for (let i = 0; i <= 40; i++) {
          const th = (i / 40) * Math.PI * 2;
          pts.push({ x: cx + rx * Math.cos(th), y: cy + ry * Math.sin(th), pressure: 0.5 });
        }
        return { points: pts, shapeType: 'ellipse', snapped: true };
      }
      return {
        points: [
          { x: minX, y: minY, pressure: 0.5 },
          { x: maxX, y: minY, pressure: 0.5 },
          { x: maxX, y: maxY, pressure: 0.5 },
          { x: minX, y: maxY, pressure: 0.5 },
          { x: minX, y: minY, pressure: 0.5 },
        ],
        shapeType: 'rect',
        snapped: true,
      };
    }
    return { points: [start, end], shapeType: 'line', snapped: true };
  }

  function buildShapePoints(start, end, preset) {
    if (preset === 'line') return [start, end];
    if (preset === 'rect') {
      return [
        { x: start.x, y: start.y, pressure: 0.5 },
        { x: end.x, y: start.y, pressure: 0.5 },
        { x: end.x, y: end.y, pressure: 0.5 },
        { x: start.x, y: end.y, pressure: 0.5 },
        { x: start.x, y: start.y, pressure: 0.5 },
      ];
    }
    if (preset === 'diamond') {
      const mx = (start.x + end.x) / 2;
      const my = (start.y + end.y) / 2;
      return [
        { x: mx, y: start.y, pressure: 0.5 },
        { x: end.x, y: my, pressure: 0.5 },
        { x: mx, y: end.y, pressure: 0.5 },
        { x: start.x, y: my, pressure: 0.5 },
        { x: mx, y: start.y, pressure: 0.5 },
      ];
    }
    if (preset === 'ellipse') {
      const cx = (start.x + end.x) / 2;
      const cy = (start.y + end.y) / 2;
      const rx = Math.abs(end.x - start.x) / 2;
      const ry = Math.abs(end.y - start.y) / 2;
      const pts = [];
      for (let i = 0; i <= 36; i++) {
        const th = (i / 36) * Math.PI * 2;
        pts.push({ x: cx + rx * Math.cos(th), y: cy + ry * Math.sin(th), pressure: 0.5 });
      }
      return pts;
    }
    const angle = Math.atan2(end.y - start.y, end.x - start.x);
    const headLen = Math.min(0.025, dist(start, end) * 0.3);
    return [
      start,
      end,
      { x: end.x - headLen * Math.cos(angle - Math.PI / 6), y: end.y - headLen * Math.sin(angle - Math.PI / 6), pressure: 0.5 },
      end,
      { x: end.x - headLen * Math.cos(angle + Math.PI / 6), y: end.y - headLen * Math.sin(angle + Math.PI / 6), pressure: 0.5 },
    ];
  }

  function isPointInPolygon(pt, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i].x, yi = poly[i].y;
      const xj = poly[j].x, yj = poly[j].y;
      const intersect = (yi > pt.y) !== (yj > pt.y) && pt.x < ((xj - xi) * (pt.y - yi)) / (yj - yi + 1e-12) + xi;
      if (intersect) inside = !inside;
    }
    return inside;
  }

  function strokeHitsPoint(stroke, pt, radius) {
    if (stroke.points.length === 1) return dist(stroke.points[0], pt) <= radius;
    for (let i = 1; i < stroke.points.length; i++) {
      if (pointToSegDist(pt, stroke.points[i - 1], stroke.points[i]) <= radius) return true;
    }
    return false;
  }

  function eraseStrokePartially(stroke, pt, radius) {
    const dense = [];
    for (let i = 0; i < stroke.points.length; i++) {
      if (i === 0) { dense.push(stroke.points[0]); continue; }
      const prev = stroke.points[i - 1];
      const curr = stroke.points[i];
      const steps = Math.max(1, Math.ceil(dist(prev, curr) / (radius * 0.45)));
      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        dense.push({
          x: prev.x + (curr.x - prev.x) * t,
          y: prev.y + (curr.y - prev.y) * t,
          pressure: prev.pressure + (curr.pressure - prev.pressure) * t,
        });
      }
    }
    let touched = false;
    const segments = [];
    let cur = [];
    for (const p of dense) {
      if (dist(p, pt) <= radius) {
        touched = true;
        if (cur.length >= 2) segments.push(cur);
        cur = [];
      } else {
        cur.push(p);
      }
    }
    if (cur.length >= 2) segments.push(cur);
    if (!touched) return [stroke];
    return segments.map((pts, idx) => ({
      ...stroke,
      id: `${stroke.id}_seg_${Date.now()}_${idx}`,
      points: pts,
      shapeType: undefined,
    }));
  }

  function getStrokeBBox(stroke) {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const p of stroke.points) {
      if (p.x < minX) minX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.x > maxX) maxX = p.x;
      if (p.y > maxY) maxY = p.y;
    }
    return { minX, minY, maxX, maxY };
  }

  // =========================================================================
  // 5. ランダム問題生成エンジン
  // =========================================================================
  const GEN_HELPERS = {
    roundTo: (n, d) => Number(n.toFixed(d)),
    toBin: (n, bits = 8) => (n >>> 0).toString(2).padStart(bits, '0').slice(-bits),
    toHex: (n) => Math.floor(n).toString(16).toUpperCase(),
    toBcd: (n) => String(Math.floor(n)).split('').map((d) => Number(d).toString(2).padStart(4, '0')).join(''),
    onesComp8: (n) => ((~n) & 0xff).toString(2).padStart(8, '0'),
    twosComp8: (n) => (((~n) + 1) & 0xff).toString(2).padStart(8, '0'),
    negToTwosComp8: (absVal) => ((256 - absVal) & 0xff).toString(2).padStart(8, '0'),
    arithShiftRight8: (signedVal, shift) => ((signedVal >> shift) & 0xff).toString(2).padStart(8, '0'),
  };

  function pickVar(rule) {
    if (rule.choices && rule.choices.length > 0) {
      return rule.choices[Math.floor(Math.random() * rule.choices.length)];
    }
    const step = rule.step && rule.step > 0 ? rule.step : 1;
    const count = Math.floor((rule.max - rule.min) / step) + 1;
    return Number((rule.min + Math.floor(Math.random() * Math.max(1, count)) * step).toFixed(6));
  }

  function interpolate(tpl, vars, answer) {
    return tpl.replace(/\$\{([^}]+)\}/g, (_, expr) => {
      const key = expr.trim();
      if (key === 'answer') return answer;
      if (key in vars) return String(vars[key]);
      try {
        const fn = new Function(...Object.keys(vars), ...Object.keys(GEN_HELPERS), 'answer', `return (${key});`);
        return String(fn(...Object.values(vars), ...Object.values(GEN_HELPERS), answer));
      } catch {
        return key;
      }
    });
  }

  function generateProblem(gen) {
    const vars = {};
    for (const [k, rule] of Object.entries(gen.variables)) vars[k] = pickVar(rule);
    let ans = '';
    try {
      const fn = new Function(...Object.keys(vars), ...Object.keys(GEN_HELPERS), `return (${gen.formula});`);
      ans = String(fn(...Object.values(vars), ...Object.values(GEN_HELPERS))).trim();
    } catch (err) {
      console.error(err);
      ans = 'ERROR';
    }
    return {
      generator: gen,
      variables: vars,
      questionText: interpolate(gen.template, vars, ans),
      correctAnswer: ans,
      explanationText: interpolate(gen.explanationTemplate, vars, ans),
    };
  }

  function normalizeAnswer(str) {
    return String(str || '')
      .trim()
      .replace(/[Ａ-Ｚａ-ｚ０-９．]/g, (s) => String.fromCharCode(s.charCodeAt(0) - 0xfee0))
      .replace(/\s+/g, '')
      .toUpperCase();
  }

  let toastTimeout = null;
  function showToast(msg) {
    const el = $('toastBanner');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => el.classList.add('hidden'), 1700);
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function closePopovers() {
    $('penDetailPopover').classList.add('hidden');
    $('layerPopover').classList.add('hidden');
  }

  // =========================================================================
  // 6. 本棚管理・PDF連続スクロール構築＆仮想遅延レンダリング
  // =========================================================================
  async function refreshBookshelf() {
    const list = await dbGetAll(STORE_BOOKS);
    list.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
    state.books = list;
    $('shelfCount').textContent = String(list.length);
    const grid = $('shelfGrid');
    grid.innerHTML = '';

    if (list.length === 0) {
      grid.innerHTML = '<div class="muted-box" style="grid-column:1/-1;">まだPDFが登録されていません。上のエリアから問題集PDFを読み込んでください。</div>';
      return;
    }

    for (const book of list) {
      const progress = book.totalPages ? Math.round((book.lastPage / book.totalPages) * 100) : 0;
      const isActive = state.activeBook && state.activeBook.bookHash === book.bookHash;
      const card = document.createElement('div');
      card.className = `book-card${isActive ? ' active' : ''}`;
      card.innerHTML = `
        <div class="book-thumb">
          ${book.coverThumbnail ? `<img src="${book.coverThumbnail}" alt="cover" />` : '📄'}
        </div>
        <div class="book-info">
          <div>
            <div class="book-title-row">
              <div class="book-name">${escapeHtml(book.title)}</div>
              <button class="layer-icon-btn btn-del-book" title="削除" type="button">🗑</button>
            </div>
            <div class="muted-text" style="margin-top:3px;">P.${book.lastPage} / ${book.totalPages} (${progress}%)</div>
          </div>
          <div>
            <div class="progress-track"><div class="progress-fill" style="width:${progress}%"></div></div>
            <div class="muted-text" style="display:flex;justify-content:space-between;margin-top:4px;">
              <span>⏱ ${Math.floor((book.studySeconds || 0) / 60)}分</span>
              <span>${new Date(book.updatedAt).toLocaleDateString('ja-JP')}</span>
            </div>
          </div>
        </div>
      `;
      card.addEventListener('click', () => openBookFromShelf(book));
      card.querySelector('.btn-del-book').addEventListener('click', async (e) => {
        e.stopPropagation();
        if (!confirm(`「${book.title}」と手書きデータを端末から削除しますか？`)) return;
        await dbDeleteBook(book.bookHash);
        if (state.activeBook && state.activeBook.bookHash === book.bookHash) {
          state.activeBook = null;
          state.pdfDoc = null;
          state.userData = null;
          $('pagesFlow').innerHTML = '';
          state.pageSlots.clear();
          updateBookLoadedUI();
        }
        await refreshBookshelf();
      });
      grid.appendChild(card);
    }
  }

  async function createCoverThumbnail(doc) {
    const page = await doc.getPage(1);
    const vp = page.getViewport({ scale: 0.35 });
    const c = document.createElement('canvas');
    c.width = Math.floor(vp.width);
    c.height = Math.floor(vp.height);
    await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
    return c.toDataURL('image/jpeg', 0.75);
  }

  async function openPdfBuffer(buffer, metaOverride, fileName) {
    if (!window.pdfjsLib) {
      alert('PDF.js ライブラリの読み込みに失敗しました。ネットワーク接続を確認して再読み込みしてください。');
      return;
    }
    const hash = metaOverride ? metaOverride.bookHash : await computeSha256(buffer);
    const doc = await window.pdfjsLib.getDocument({ data: buffer.slice(0) }).promise;

    let meta = metaOverride;
    if (!meta) {
      const existing = state.books.find((b) => b.bookHash === hash);
      if (existing) {
        meta = { ...existing, updatedAt: new Date().toISOString() };
      } else {
        const thumb = await createCoverThumbnail(doc);
        meta = {
          bookHash: hash,
          fileName: fileName || 'document.pdf',
          title: (fileName || '教材PDF').replace(/\.pdf$/i, ''),
          totalPages: doc.numPages,
          lastPage: 1,
          coverThumbnail: thumb,
          updatedAt: new Date().toISOString(),
          studySeconds: 0,
        };
      }
      await dbPut(STORE_PDFS, { bookHash: hash, buffer });
      await dbPut(STORE_BOOKS, meta);
    }

    let udata = await dbGet(STORE_USER, hash);
    if (!udata) {
      udata = createEmptyUserData(hash);
      if (/全商|情処|プログラミング/.test(meta.title)) {
        udata.pack = JSON.parse(JSON.stringify(BUILTIN_ZENSHO_PACK));
      }
      await dbPut(STORE_USER, udata);
    }

    // 1ページ目の寸法から基準アスペクト比を取得
    const p1 = await doc.getPage(1);
    const vp1 = p1.getViewport({ scale: 1.0 });
    state.basePageWidth = vp1.width;
    state.basePageHeight = vp1.height;

    state.pdfDoc = doc;
    state.activeBook = meta;
    state.userData = udata;
    state.currentPage = Math.min(doc.numPages, Math.max(1, meta.lastPage || 1));
    state.activeLayerId = (udata.layers && udata.layers[0]) ? udata.layers[0].id : 'layer_1';
    state.selectedPage = null;
    state.selectedStrokeIds = [];
    state.revealedMemoryIds.clear();

    $('bookshelfModal').classList.add('hidden');
    buildContinuousPageSlots();
    updateBookLoadedUI();
    updatePageNavIndicators();

    // 前回開いていたページへ即座にスクロール＆描画
    requestAnimationFrame(() => {
      scrollToPage(state.currentPage, 'auto');
      updateVisiblePagesAndRender();
    });
    await refreshBookshelf();
  }

  async function openBookFromShelf(book) {
    const rec = await dbGet(STORE_PDFS, book.bookHash);
    if (!rec || !rec.buffer) {
      alert('PDFデータが見つかりませんでした。もう一度ファイルを選択してください。');
      return;
    }
    await openPdfBuffer(rec.buffer, book, book.fileName);
  }

  async function handlePdfFileSelect(file) {
    if (!file) return;
    try {
      showToast('PDFを読み込み中...');
      const buffer = await file.arrayBuffer();
      await openPdfBuffer(buffer, null, file.name);
      showToast('PDFを読み込みました');
    } catch (err) {
      console.error(err);
      alert('PDFの読み込みに失敗しました。ファイル形式をご確認ください。');
    }
  }

  // 全ページのDOMスロットを軽量生成（連続スクロールの土台）
  function buildContinuousPageSlots() {
    const flow = $('pagesFlow');
    flow.innerHTML = '';
    state.pageSlots.clear();
    if (!state.pdfDoc) return;

    const estW = Math.floor(state.basePageWidth * state.scale);
    const estH = Math.floor(state.basePageHeight * state.scale);

    const frag = document.createDocumentFragment();
    for (let p = 1; p <= state.pdfDoc.numPages; p++) {
      const card = document.createElement('div');
      card.className = 'page-card';
      card.dataset.page = String(p);
      card.style.width = `${estW}px`;
      card.style.height = `${estH}px`;

      const badge = document.createElement('div');
      badge.className = 'page-badge';
      badge.textContent = `P.${p}`;

      const pdfCanvas = document.createElement('canvas');
      pdfCanvas.className = 'pdf-canvas';
      pdfCanvas.style.width = `${estW}px`;
      pdfCanvas.style.height = `${estH}px`;

      const inkCanvas = document.createElement('canvas');
      inkCanvas.className = 'ink-canvas';
      inkCanvas.dataset.page = String(p);
      inkCanvas.style.width = `${estW}px`;
      inkCanvas.style.height = `${estH}px`;

      attachInkEventsToCanvas(inkCanvas, p);

      card.appendChild(badge);
      card.appendChild(pdfCanvas);
      card.appendChild(inkCanvas);
      frag.appendChild(card);

      state.pageSlots.set(p, {
        pageNum: p,
        card,
        pdfCanvas,
        inkCanvas,
        width: estW,
        height: estH,
        renderedScale: null,
        rendering: false,
      });
    }
    flow.appendChild(frag);
  }

  // スケール変更時に全スロットのサイズを更新し、現在ページ位置を維持
  function applyScaleToAllSlots(nextScale) {
    if (!state.pdfDoc) return;
    const keepPage = state.currentPage;
    state.scale = Math.max(0.55, Math.min(3.0, Number(nextScale.toFixed(2))));
    $('labelZoom').textContent = `${Math.round(state.scale * 100)}%`;

    const estW = Math.floor(state.basePageWidth * state.scale);
    const estH = Math.floor(state.basePageHeight * state.scale);

    for (const slot of state.pageSlots.values()) {
      slot.width = estW;
      slot.height = estH;
      slot.renderedScale = null;
      slot.card.style.width = `${estW}px`;
      slot.card.style.height = `${estH}px`;
      slot.pdfCanvas.style.width = `${estW}px`;
      slot.pdfCanvas.style.height = `${estH}px`;
      slot.inkCanvas.style.width = `${estW}px`;
      slot.inkCanvas.style.height = `${estH}px`;
    }

    scrollToPage(keepPage, 'auto');
    updateVisiblePagesAndRender();
  }

  // 指定ページの高精細PDFレンダリング（遅延描画）
  async function ensurePageRendered(pageNum) {
    if (!state.pdfDoc) return;
    const slot = state.pageSlots.get(pageNum);
    if (!slot || slot.rendering || slot.renderedScale === state.scale) return;

    slot.rendering = true;
    const targetScale = state.scale;
    try {
      const page = await state.pdfDoc.getPage(pageNum);
      const vp = page.getViewport({ scale: targetScale });
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssW = Math.floor(vp.width);
      const cssH = Math.floor(vp.height);

      slot.width = cssW;
      slot.height = cssH;
      slot.card.style.width = `${cssW}px`;
      slot.card.style.height = `${cssH}px`;
      slot.pdfCanvas.style.width = `${cssW}px`;
      slot.pdfCanvas.style.height = `${cssH}px`;
      slot.inkCanvas.style.width = `${cssW}px`;
      slot.inkCanvas.style.height = `${cssH}px`;

      slot.pdfCanvas.width = Math.floor(cssW * dpr);
      slot.pdfCanvas.height = Math.floor(cssH * dpr);
      const ctx = slot.pdfCanvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      await page.render({ canvasContext: ctx, viewport: vp }).promise;

      slot.renderedScale = targetScale;
      redrawInkForPage(pageNum);
    } catch (e) {
      console.error(`P.${pageNum} レンダリングエラー:`, e);
    } finally {
      slot.rendering = false;
    }
  }

  // 遠く離れたページのCanvasメモリを解放（200P対応の要）
  function unloadDistantPages(centerPage) {
    for (const [p, slot] of state.pageSlots.entries()) {
      if (Math.abs(p - centerPage) > 5 && slot.renderedScale !== null) {
        slot.pdfCanvas.width = 1;
        slot.pdfCanvas.height = 1;
        slot.inkCanvas.width = 1;
        slot.inkCanvas.height = 1;
        slot.renderedScale = null;
      }
    }
  }

  // スクロール位置から「現在中央に最も近いページ」を検出し、前後2ページをレンダリング
  let scrollCheckRaf = false;
  function scheduleVisiblePagesCheck() {
    if (scrollCheckRaf) return;
    scrollCheckRaf = true;
    requestAnimationFrame(() => {
      scrollCheckRaf = false;
      updateVisiblePagesAndRender();
    });
  }

  function updateVisiblePagesAndRender() {
    if (!state.pdfDoc || state.pageSlots.size === 0) return;
    const scroller = $('viewerScroll');
    const sRect = scroller.getBoundingClientRect();
    const isVert = state.scrollDirection === 'vertical';
    const centerCoord = isVert ? sRect.top + sRect.height / 2 : sRect.left + sRect.width / 2;

    let closestPage = state.currentPage;
    let minDist = Infinity;

    for (const [p, slot] of state.pageSlots.entries()) {
      const r = slot.card.getBoundingClientRect();
      const cardCenter = isVert ? r.top + r.height / 2 : r.left + r.width / 2;
      const d = Math.abs(cardCenter - centerCoord);
      if (d < minDist) {
        minDist = d;
        closestPage = p;
      }
    }

    if (closestPage !== state.currentPage) {
      state.currentPage = closestPage;
      updatePageNavIndicators();
      if (state.activeBook) {
        state.activeBook.lastPage = closestPage;
        state.activeBook.updatedAt = new Date().toISOString();
        dbPut(STORE_BOOKS, state.activeBook).catch(() => {});
      }
      if (state.fcNearPage && state.activeTab === 'flashcards') {
        renderFlashcardsUI();
      }
    }

    // 現在ページ＋前後2ページを高精細描画
    const range = [closestPage, closestPage + 1, closestPage - 1, closestPage + 2, closestPage - 2]
      .filter((p) => p >= 1 && p <= state.pdfDoc.numPages);
    for (const p of range) {
      ensurePageRendered(p);
    }
    unloadDistantPages(closestPage);
  }

  function scrollToPage(pageNum, behavior = 'smooth') {
    if (!state.pdfDoc) return;
    const clamped = Math.max(1, Math.min(state.pdfDoc.numPages, pageNum));
    const slot = state.pageSlots.get(clamped);
    if (!slot) return;
    state.currentPage = clamped;
    updatePageNavIndicators();

    const scroller = $('viewerScroll');
    if (state.scrollDirection === 'vertical') {
      scroller.scrollTo({
        top: Math.max(0, slot.card.offsetTop - 16),
        behavior,
      });
    } else {
      scroller.scrollTo({
        left: Math.max(0, slot.card.offsetLeft - 16),
        behavior,
      });
    }

    if (state.activeBook) {
      state.activeBook.lastPage = clamped;
      state.activeBook.updatedAt = new Date().toISOString();
      dbPut(STORE_BOOKS, state.activeBook).catch(() => {});
    }

    ensurePageRendered(clamped);
    if (clamped + 1 <= state.pdfDoc.numPages) ensurePageRendered(clamped + 1);
    if (clamped - 1 >= 1) ensurePageRendered(clamped - 1);
  }

  function updatePageNavIndicators() {
    if (!state.pdfDoc) return;
    $('inputPageNum').value = String(state.currentPage);
    $('inputPageNum').max = String(state.pdfDoc.numPages);
    $('labelTotalPages').textContent = `/ ${state.pdfDoc.numPages}`;
    $('labelZoom').textContent = `${Math.round(state.scale * 100)}%`;
    $('btnPrevPage').disabled = state.currentPage <= 1;
    $('btnNextPage').disabled = state.currentPage >= state.pdfDoc.numPages;
    $('layerPopPage').textContent = String(state.currentPage);
    updateHistoryButtons();
    renderTocList();
  }

  function toggleScrollDirection() {
    const keepPage = state.currentPage;
    state.scrollDirection = state.scrollDirection === 'vertical' ? 'horizontal' : 'vertical';
    const isVert = state.scrollDirection === 'vertical';
    $('viewerScroll').classList.toggle('mode-vertical', isVert);
    $('viewerScroll').classList.toggle('mode-horizontal', !isVert);
    $('pagesFlow').classList.toggle('mode-vertical', isVert);
    $('pagesFlow').classList.toggle('mode-horizontal', !isVert);
    $('btnScrollDir').textContent = isVert ? '↕ 縦スクロール' : '↔ 横スクロール';
    showToast(isVert ? '縦スクロール表示に切り替えました' : '横スクロール表示に切り替えました');
    requestAnimationFrame(() => {
      scrollToPage(keepPage, 'auto');
      updateVisiblePagesAndRender();
    });
  }

  // =========================================================================
  // 7. インク描画エンジン＆ペン1点途切れ完全修正（Pointer Events + CoalescedEvents）
  // =========================================================================
  function pageKeyOf(pageNum) { return `page_${pageNum}`; }

  function getStrokesForPage(pageNum) {
    if (!state.userData) return {};
    return state.userData.strokes[pageKeyOf(pageNum)] || {};
  }

  function commitStrokesForPage(pageNum, nextPageStrokes) {
    if (!state.userData) return;
    const pk = pageKeyOf(pageNum);
    const prev = state.userData.strokes[pk] || {};
    if (!state.undoStacks[pk]) state.undoStacks[pk] = [];
    state.undoStacks[pk].push(JSON.parse(JSON.stringify(prev)));
    if (state.undoStacks[pk].length > MAX_UNDO_STEPS) state.undoStacks[pk].shift();
    state.redoStacks[pk] = [];

    state.userData.strokes[pk] = nextPageStrokes;
    state.currentPage = pageNum;
    persistUserData();
    updateHistoryButtons();
    redrawInkForPage(pageNum);
  }

  function updateHistoryButtons() {
    const pk = pageKeyOf(state.currentPage);
    $('btnUndo').disabled = !(state.undoStacks[pk] && state.undoStacks[pk].length > 0);
    $('btnRedo').disabled = !(state.redoStacks[pk] && state.redoStacks[pk].length > 0);
  }

  function drawStroke(ctx, st, w, h, selected) {
    if (!st.points || st.points.length === 0) return;
    ctx.save();
    const baseW = st.width * state.scale;

    if (st.toolType === 'memoryMarker' && state.pen.memoryHideMode) {
      const revealed = state.revealedMemoryIds.has(st.id);
      ctx.globalAlpha = revealed ? 0.18 : 0.96;
      ctx.strokeStyle = revealed ? '#fbbf24' : '#0f172a';
      ctx.lineCap = 'butt';
      ctx.lineJoin = 'round';
      ctx.lineWidth = baseW;
    } else if (st.toolType === 'highlighter' || st.toolType === 'memoryMarker') {
      ctx.globalAlpha = 0.35;
      ctx.strokeStyle = st.toolType === 'memoryMarker' ? '#f97316' : st.color;
      ctx.lineCap = 'butt';
      ctx.lineJoin = 'round';
      ctx.lineWidth = baseW;
    } else {
      ctx.globalAlpha = 1;
      ctx.strokeStyle = st.color;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = baseW;
    }

    ctx.beginPath();
    ctx.moveTo(st.points[0].x * w, st.points[0].y * h);
    if (st.points.length === 1) {
      ctx.lineTo(st.points[0].x * w + 0.1, st.points[0].y * h + 0.1);
    } else if (st.points.length === 2 || st.isSnapped || st.toolType === 'shape') {
      for (let i = 1; i < st.points.length; i++) {
        ctx.lineTo(st.points[i].x * w, st.points[i].y * h);
      }
    } else {
      // 滑らかな二次ベジェ曲線補間
      for (let i = 1; i < st.points.length - 1; i++) {
        const xc = ((st.points[i].x + st.points[i + 1].x) / 2) * w;
        const yc = ((st.points[i].y + st.points[i + 1].y) / 2) * h;
        ctx.quadraticCurveTo(st.points[i].x * w, st.points[i].y * h, xc, yc);
      }
      const last = st.points[st.points.length - 1];
      ctx.lineTo(last.x * w, last.y * h);
    }
    ctx.stroke();

    if (selected) {
      const box = getStrokeBBox(st);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#2563eb';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.strokeRect(
        box.minX * w - 4,
        box.minY * h - 4,
        Math.max(8, (box.maxX - box.minX) * w + 8),
        Math.max(8, (box.maxY - box.minY) * h + 8)
      );
    }
    ctx.restore();
  }

  const inkRafPages = new Set();
  function scheduleInkRedraw(pageNum) {
    if (inkRafPages.has(pageNum)) return;
    inkRafPages.add(pageNum);
    requestAnimationFrame(() => {
      inkRafPages.delete(pageNum);
      redrawInkForPage(pageNum);
    });
  }

  function redrawInkForPage(pageNum) {
    const slot = state.pageSlots.get(pageNum);
    if (!slot || !state.userData || slot.renderedScale === null) return;
    const canvas = slot.inkCanvas;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const tw = Math.floor(slot.width * dpr);
    const th = Math.floor(slot.height * dpr);
    if (canvas.width !== tw || canvas.height !== th) {
      canvas.width = tw;
      canvas.height = th;
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, slot.width, slot.height);

    const pStrokes = getStrokesForPage(pageNum);
    for (const layer of state.userData.layers) {
      if (!layer.visible) continue;
      const list = pStrokes[layer.id] || [];
      for (const st of list) {
        const isSel = state.selectedPage === pageNum && state.selectedStrokeIds.includes(st.id);
        drawStroke(ctx, st, slot.width, slot.height, isSel);
      }
    }

    if (state.drawingPage === pageNum && state.activeStroke) {
      drawStroke(ctx, state.activeStroke, slot.width, slot.height, false);
    }

    if (state.drawingPage === pageNum && state.lassoPoly.length > 1) {
      ctx.save();
      ctx.strokeStyle = '#2563eb';
      ctx.fillStyle = 'rgba(37, 99, 235, 0.1)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      state.lassoPoly.forEach((p, idx) => {
        if (idx === 0) ctx.moveTo(p.x * slot.width, p.y * slot.height);
        else ctx.lineTo(p.x * slot.width, p.y * slot.height);
      });
      ctx.stroke();
      ctx.fill();
      ctx.restore();
    }

    if (state.drawingPage === pageNum && state.snipRect) {
      const r = state.snipRect;
      const x = Math.min(r.x1, r.x2) * slot.width;
      const y = Math.min(r.y1, r.y2) * slot.height;
      const rw = Math.abs(r.x2 - r.x1) * slot.width;
      const rh = Math.abs(r.y2 - r.y1) * slot.height;
      ctx.save();
      ctx.strokeStyle = '#16a34a';
      ctx.fillStyle = 'rgba(22, 163, 74, 0.16)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.fillRect(x, y, rw, rh);
      ctx.strokeRect(x, y, rw, rh);
      ctx.restore();
    }
  }

  function redrawAllVisibleInks() {
    for (const [p, slot] of state.pageSlots.entries()) {
      if (slot.renderedScale !== null) redrawInkForPage(p);
    }
  }

  function getNormPt(e, canvas) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
      pressure: e.pressure && e.pressure > 0 ? e.pressure : 0.5,
    };
  }

  function clearLongPress() {
    if (state.longPressTimer) {
      clearTimeout(state.longPressTimer);
      state.longPressTimer = null;
    }
  }

  function updateSelectionBar() {
    const bar = $('selectionBar');
    if (state.selectedStrokeIds.length > 0) {
      $('selectionCountText').textContent = `${state.selectedStrokeIds.length}本選択`;
      bar.classList.remove('hidden');
    } else {
      bar.classList.add('hidden');
    }
  }

  function applyEraserOnPage(pageNum, pt) {
    const pStrokes = getStrokesForPage(pageNum);
    const list = pStrokes[state.activeLayerId] || [];
    if (list.length === 0) return;
    const radius = 0.018;
    if (state.pen.tool === 'eraserStroke') {
      const filtered = list.filter((st) => !strokeHitsPoint(st, pt, radius));
      if (filtered.length !== list.length) {
        commitStrokesForPage(pageNum, { ...pStrokes, [state.activeLayerId]: filtered });
      }
    } else {
      let changed = false;
      const next = [];
      for (const st of list) {
        const parts = eraseStrokePartially(st, pt, radius);
        if (parts.length !== 1 || parts[0] !== st) changed = true;
        next.push(...parts);
      }
      if (changed) {
        commitStrokesForPage(pageNum, { ...pStrokes, [state.activeLayerId]: next });
      }
    }
  }

  // -------------------------------------------------------------------------
  // 3重パームガード ヘルパー関数群
  // -------------------------------------------------------------------------
  const PEN_COOLDOWN_MS = 650;      // ペン離脱後0.65秒間は指操作を完全遮断
  const PALM_MAX_SIZE_PX = 34;      // 34px以上の広い接触幅・高さは手のひらと判定
  const PALM_MAX_AREA_PX2 = 1050;   // 接触面積が大きい場合も手のひらと判定
  const PAN_DEADZONE_PX = 14;       // 14px以上の明確な指ドラッグでのみスクロール開始
  const PINCH_DEADZONE_PX = 20;     // 20px以上の距離変化でのみピンチズーム開始
  const PINCH_MIN_SPAN_PX = 45;     // 2点間の距離が近すぎる誤検知（手のひら分割）を除外

  function isPenGuardActive() {
    if (state.drawingPage !== null) return true;
    if (state.penHovering) return true;
    return Date.now() - state.lastPenActiveTime < PEN_COOLDOWN_MS;
  }

  function isLikelyPalmTouch(e) {
    if (e.pointerType !== 'touch') return false;
    const w = e.width || 0;
    const h = e.height || 0;
    if (w >= PALM_MAX_SIZE_PX || h >= PALM_MAX_SIZE_PX) return true;
    if (w > 1 && h > 1 && w * h >= PALM_MAX_AREA_PX2) return true;
    return false;
  }

  function resetTouchGestures() {
    state.activeTouches.clear();
    state.touchPanOrigin = null;
    state.touchPanLast = null;
    state.touchPanActivated = false;
    state.pinchStartDist = null;
    state.pinchActivated = false;
  }

  function notifyPenPresence(isHoveringNow) {
    state.lastPenActiveTime = Date.now();
    if (typeof isHoveringNow === 'boolean') {
      state.penHovering = isHoveringNow;
    }
    // ペンを検知した瞬間に進行中の指スクロール・ピンチを即座に中断
    if (state.activeTouches.size > 0 || state.touchPanActivated || state.pinchActivated) {
      resetTouchGestures();
    }
  }

  function updatePalmModeButton() {
    const btn = $('btnPalmToggle');
    if (!btn) return;
    const mode = state.pen.palmMode;
    btn.classList.remove('on', 'tb-amber');
    if (mode === 'pen') {
      btn.textContent = '✋ ペン専用: ON';
      btn.title = 'ON: 3重パームガード付き（ペン描画・指スクロール）';
      btn.classList.add('on');
    } else if (mode === 'lock') {
      btn.textContent = '🔒 画面ロック: ON';
      btn.title = '画面位置と倍率を完全固定（指タッチを全遮断）';
      btn.classList.add('tb-amber', 'on');
    } else {
      btn.textContent = '☝️ 指描き可: OFF';
      btn.title = 'ペンがないときに指でも書き込み可能';
    }
  }

  // 各ページのインクキャンバスにイベントをバインド
  function attachInkEventsToCanvas(canvas, pageNum) {
    // 右クリックや長押しコンテキストメニューでペンが途切れるのを防止
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    // スタイラスペンのホバー検知（ペン先が画面に近づいた時点で即座に指操作をロック）
    canvas.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'pen') notifyPenPresence(true);
    });
    canvas.addEventListener('pointerleave', (e) => {
      if (e.pointerType === 'pen') notifyPenPresence(false);
    });

    canvas.addEventListener('pointerdown', (e) => {
      if (!state.userData) return;
      closePopovers();

      if (e.pointerType === 'pen') {
        notifyPenPresence(true);
      }

      const pt = getNormPt(e, canvas);

      // 1. 暗記モードON時：暗記マーカー箇所のタップで黒塗りを一時透過
      //    （手のひら接触は誤爆防止のため除外）
      if (state.pen.memoryHideMode && !isLikelyPalmTouch(e)) {
        const pStrokes = getStrokesForPage(pageNum);
        for (const layer of state.userData.layers) {
          if (!layer.visible) continue;
          const hit = (pStrokes[layer.id] || []).find(
            (st) => st.toolType === 'memoryMarker' && strokeHitsPoint(st, pt, 0.028)
          );
          if (hit) {
            e.preventDefault();
            if (state.revealedMemoryIds.has(hit.id)) state.revealedMemoryIds.delete(hit.id);
            else state.revealedMemoryIds.add(hit.id);
            redrawInkForPage(pageNum);
            return;
          }
        }
      }

      // 2. タッチ入力（指／手のひら）の3重パームガード＆モード別制御
      if (e.pointerType === 'touch') {
        // 画面完全ロックモード時はすべての指タッチを無条件で完全遮断
        if (state.pen.palmMode === 'lock') {
          e.preventDefault();
          resetTouchGestures();
          return;
        }

        // ペンホバー中・ペン描画中・ペン離脱後クールダウン中は指タッチを完全遮断
        if (isPenGuardActive()) {
          e.preventDefault();
          resetTouchGestures();
          return;
        }

        // 手のひらの広い接触面積を検知した場合は即座に無視（既存の指ジェスチャーも中止）
        if (isLikelyPalmTouch(e)) {
          e.preventDefault();
          resetTouchGestures();
          return;
        }

        // ペン専用モード（3重パームガードON）時の指スクロール＆2本指ピンチ待機
        if (state.pen.palmMode === 'pen') {
          e.preventDefault();
          try { canvas.setPointerCapture(e.pointerId); } catch {}
          state.activeTouches.set(e.pointerId, {
            x: e.clientX,
            y: e.clientY,
            startX: e.clientX,
            startY: e.clientY,
          });

          // 3点以上の同時接触は手のひら判定として全リセット
          if (state.activeTouches.size >= 3) {
            resetTouchGestures();
            return;
          }

          if (state.activeTouches.size === 1) {
            state.touchPanOrigin = { x: e.clientX, y: e.clientY };
            state.touchPanLast = { x: e.clientX, y: e.clientY };
            state.touchPanActivated = false;
            state.pinchStartDist = null;
            state.pinchActivated = false;
          } else if (state.activeTouches.size === 2) {
            const pts = Array.from(state.activeTouches.values());
            const span = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
            state.touchPanOrigin = null;
            state.touchPanLast = null;
            state.touchPanActivated = false;
            if (span >= PINCH_MIN_SPAN_PX) {
              state.pinchStartDist = span;
              state.pinchStartScale = state.scale;
              state.pinchActivated = false;
            } else {
              state.pinchStartDist = null;
              state.pinchActivated = false;
            }
          }
          return;
        }

        // 指描き可モード（palmMode === 'off'）でも2本指はピンチズームへ移行
        state.activeTouches.set(e.pointerId, {
          x: e.clientX,
          y: e.clientY,
          startX: e.clientX,
          startY: e.clientY,
        });
        if (state.activeTouches.size === 2) {
          e.preventDefault();
          const pts = Array.from(state.activeTouches.values());
          const span = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
          state.drawingPage = null;
          state.activeStroke = null;
          state.activePointerId = null;
          if (span >= PINCH_MIN_SPAN_PX) {
            state.pinchStartDist = span;
            state.pinchStartScale = state.scale;
            state.pinchActivated = false;
          }
          return;
        }
        if (state.activeTouches.size >= 3) {
          e.preventDefault();
          resetTouchGestures();
          return;
        }
      }

      // 3. ここからペン / マウス / (指描き可モード時の1本指) による描画開始
      e.preventDefault();
      try { canvas.setPointerCapture(e.pointerId); } catch {}
      state.activePointerId = e.pointerId;
      state.currentPage = pageNum;
      updatePageNavIndicators();

      // 範囲切り抜き→単語化
      if (state.pen.tool === 'snipCard') {
        state.drawingPage = pageNum;
        state.snipRect = { x1: pt.x, y1: pt.y, x2: pt.x, y2: pt.y };
        redrawInkForPage(pageNum);
        return;
      }

      const curLayer = state.userData.layers.find((l) => l.id === state.activeLayerId);
      if (!curLayer || curLayer.locked || !curLayer.visible) {
        showToast('選択中レイヤーが非表示またはロックされています');
        return;
      }

      state.drawingPage = pageNum;

      if (state.pen.tool === 'lasso') {
        if (state.selectedPage === pageNum && state.selectedStrokeIds.length > 0) {
          const list = getStrokesForPage(pageNum)[state.activeLayerId] || [];
          const hitSel = list.some((st) => state.selectedStrokeIds.includes(st.id) && strokeHitsPoint(st, pt, 0.032));
          if (hitSel) {
            state.draggingSelection = true;
            state.dragStart = { x: pt.x, y: pt.y };
            return;
          }
        }
        state.draggingSelection = false;
        const oldSelPage = state.selectedPage;
        state.selectedPage = null;
        state.selectedStrokeIds = [];
        updateSelectionBar();
        if (oldSelPage && oldSelPage !== pageNum) redrawInkForPage(oldSelPage);
        state.lassoPoly = [pt];
        redrawInkForPage(pageNum);
        return;
      }

      if (state.pen.tool === 'eraserStroke' || state.pen.tool === 'eraserPartial') {
        applyEraserOnPage(pageNum, pt);
        return;
      }

      const isHl = state.pen.tool === 'highlighter' || state.pen.tool === 'memoryMarker';
      state.activeStroke = {
        id: `st_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        toolType: state.pen.tool === 'shape' ? 'shape' : isHl ? state.pen.tool : 'pen',
        color: state.pen.color,
        width: isHl ? state.pen.highlighterWidth : state.pen.penWidth,
        points: [pt],
        shapeType: state.pen.tool === 'shape' ? state.pen.shapePreset : undefined,
        isSnapped: false,
      };
      state.lastMovePos = { x: pt.x, y: pt.y };
      scheduleInkRedraw(pageNum);
    });

    canvas.addEventListener('pointermove', (e) => {
      // ペンのホバー移動中も常にペン優先ロックを更新
      if (e.pointerType === 'pen') {
        notifyPenPresence(true);
      }

      // 指スクロール＆2本指ピンチズーム処理（3重パームガード付き）
      if (e.pointerType === 'touch' && state.activeTouches.has(e.pointerId)) {
        if (state.pen.palmMode === 'lock' || isPenGuardActive() || isLikelyPalmTouch(e)) {
          e.preventDefault();
          resetTouchGestures();
          return;
        }

        const prevTouch = state.activeTouches.get(e.pointerId);
        state.activeTouches.set(e.pointerId, {
          ...prevTouch,
          x: e.clientX,
          y: e.clientY,
        });

        // 2本指ピンチズーム（デッドゾーン20pxを超えた明確なピンチのみ発動）
        if (state.activeTouches.size === 2 && state.pinchStartDist) {
          e.preventDefault();
          const pts = Array.from(state.activeTouches.values());
          const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);

          if (!state.pinchActivated) {
            if (Math.abs(d - state.pinchStartDist) < PINCH_DEADZONE_PX) {
              return;
            }
            // デッドゾーン突破時点で基準値を再セットし、急激な倍率ジャンプを防止
            state.pinchActivated = true;
            state.pinchStartDist = d;
            state.pinchStartScale = state.scale;
            return;
          }

          const targetScale = state.pinchStartScale * (d / state.pinchStartDist);
          if (Math.abs(targetScale - state.scale) >= 0.08) {
            applyScaleToAllSlots(targetScale);
          }
          return;
        }

        // 1本指スクロール（デッドゾーン14pxを超えた明確なドラッグのみ発動）
        if (state.pen.palmMode === 'pen' && state.activeTouches.size === 1 && state.touchPanOrigin && state.touchPanLast) {
          e.preventDefault();
          if (!state.touchPanActivated) {
            const moved = Math.hypot(
              e.clientX - state.touchPanOrigin.x,
              e.clientY - state.touchPanOrigin.y
            );
            if (moved < PAN_DEADZONE_PX) {
              return;
            }
            // デッドゾーン突破時点から滑らかに移動開始（ガクッと飛ばない）
            state.touchPanActivated = true;
            state.touchPanLast = { x: e.clientX, y: e.clientY };
            return;
          }

          const dx = e.clientX - state.touchPanLast.x;
          const dy = e.clientY - state.touchPanLast.y;
          state.touchPanLast = { x: e.clientX, y: e.clientY };
          const scroller = $('viewerScroll');
          scroller.scrollLeft -= dx;
          scroller.scrollTop -= dy;
          return;
        }
      }

      if (state.drawingPage !== pageNum || state.activePointerId !== e.pointerId) return;
      e.preventDefault();

      // 高頻度スタイラス座標（getCoalescedEvents）を取りこぼさず取得
      const events = typeof e.getCoalescedEvents === 'function' ? e.getCoalescedEvents() : [e];
      const latestEv = events[events.length - 1] || e;
      const latestPt = getNormPt(latestEv, canvas);

      if (state.pen.tool === 'snipCard' && state.snipRect) {
        state.snipRect.x2 = latestPt.x;
        state.snipRect.y2 = latestPt.y;
        scheduleInkRedraw(pageNum);
        return;
      }

      if (state.pen.tool === 'lasso') {
        if (state.draggingSelection && state.dragStart) {
          const dx = latestPt.x - state.dragStart.x;
          const dy = latestPt.y - state.dragStart.y;
          state.dragStart = { x: latestPt.x, y: latestPt.y };
          const pStrokes = getStrokesForPage(pageNum);
          const moved = (pStrokes[state.activeLayerId] || []).map((st) =>
            state.selectedStrokeIds.includes(st.id)
              ? { ...st, points: st.points.map((p) => ({ ...p, x: p.x + dx, y: p.y + dy })) }
              : st
          );
          state.userData.strokes[pageKeyOf(pageNum)] = { ...pStrokes, [state.activeLayerId]: moved };
          scheduleInkRedraw(pageNum);
        } else {
          state.lassoPoly.push(latestPt);
          scheduleInkRedraw(pageNum);
        }
        return;
      }

      if (state.pen.tool === 'eraserStroke' || state.pen.tool === 'eraserPartial') {
        for (const ev of events) applyEraserOnPage(pageNum, getNormPt(ev, canvas));
        return;
      }

      const st = state.activeStroke;
      if (!st) return;

      if (st.toolType === 'shape' && st.shapeType) {
        st.points = buildShapePoints(st.points[0], latestPt, st.shapeType);
        scheduleInkRedraw(pageNum);
        return;
      }

      if ((st.toolType === 'highlighter' || st.toolType === 'memoryMarker') && state.pen.highlighterMode === 'straight') {
        const s = st.points[0];
        const endPt = Math.abs(latestPt.y - s.y) < 0.015 ? { ...latestPt, y: s.y } : latestPt;
        st.points = [s, endPt];
        scheduleInkRedraw(pageNum);
        return;
      }

      if (st.isSnapped) {
        if (st.shapeType === 'line') {
          st.points = [st.points[0], latestPt];
          scheduleInkRedraw(pageNum);
        }
        return;
      }

      // 通常ボールペン・フリー蛍光ペン：間引きつつ高精細に座標追加
      for (const ev of events) {
        const pt = getNormPt(ev, canvas);
        const prev = st.points[st.points.length - 1];
        if (!prev || dist(prev, pt) > 0.0012) {
          st.points.push(pt);
        }
      }
      scheduleInkRedraw(pageNum);

      // ボールペン長押しスナップ補正（0.5秒静止で直線・四角形・楕円化）
      if (st.toolType === 'pen' && state.pen.longPressSnap) {
        if (!state.lastMovePos || dist(state.lastMovePos, latestPt) > 0.004) {
          state.lastMovePos = { x: latestPt.x, y: latestPt.y };
          clearLongPress();
          state.longPressTimer = setTimeout(() => {
            if (!state.activeStroke || state.activeStroke.isSnapped || state.drawingPage !== pageNum) return;
            const res = snapFreehandToShape(state.activeStroke.points);
            if (res.snapped) {
              state.activeStroke.points = res.points;
              state.activeStroke.shapeType = res.shapeType;
              state.activeStroke.isSnapped = true;
              const labels = { line: '✨ 直線に補正しました', rect: '✨ 四角形に補正しました', ellipse: '✨ 円・楕円に補正しました' };
              showToast(labels[res.shapeType] || '✨ 図形に補正しました');
              redrawInkForPage(pageNum);
            }
          }, 500);
        }
      }
    });

    const onFinishPointer = (e) => {
      if (e.pointerType === 'pen') {
        state.lastPenActiveTime = Date.now();
      }

      if (e.pointerType === 'touch') {
        state.activeTouches.delete(e.pointerId);
        if (state.activeTouches.size < 2) {
          state.pinchStartDist = null;
          state.pinchActivated = false;
        }
        if (state.activeTouches.size === 0) {
          state.touchPanOrigin = null;
          state.touchPanLast = null;
          state.touchPanActivated = false;
        }
      }

      if (state.drawingPage !== pageNum || state.activePointerId !== e.pointerId) return;
      clearLongPress();
      state.drawingPage = null;
      state.activePointerId = null;

      if (state.pen.tool === 'snipCard' && state.snipRect) {
        const r = state.snipRect;
        state.snipRect = null;
        redrawInkForPage(pageNum);
        const slot = state.pageSlots.get(pageNum);
        const pdfCanvas = slot && slot.pdfCanvas;
        if (pdfCanvas && Math.abs(r.x2 - r.x1) > 0.02 && Math.abs(r.y2 - r.y1) > 0.02) {
          const sx = Math.min(r.x1, r.x2) * pdfCanvas.width;
          const sy = Math.min(r.y1, r.y2) * pdfCanvas.height;
          const sw = Math.abs(r.x2 - r.x1) * pdfCanvas.width;
          const sh = Math.abs(r.y2 - r.y1) * pdfCanvas.height;
          const crop = document.createElement('canvas');
          crop.width = Math.max(1, Math.floor(sw));
          crop.height = Math.max(1, Math.floor(sh));
          crop.getContext('2d').drawImage(pdfCanvas, sx, sy, sw, sh, 0, 0, crop.width, crop.height);
          state.pendingSnip = { imageBase64: crop.toDataURL('image/png'), page: pageNum };
          setPenTool('pen');
          if (!state.drawerOpen) toggleDrawerOpen(true);
          switchDrawerTab('flashcards');
          state.fcMode = 'create';
          $('inputFcPage').value = String(pageNum);
          renderFlashcardsUI();
          showToast(`P.${pageNum}の切り抜きを単語作成へ送りました`);
        }
        return;
      }

      if (state.pen.tool === 'lasso') {
        if (state.draggingSelection) {
          state.draggingSelection = false;
          persistUserData();
        } else if (state.lassoPoly.length > 3) {
          const list = getStrokesForPage(pageNum)[state.activeLayerId] || [];
          const matched = list
            .filter((st) => st.points.some((p) => isPointInPolygon(p, state.lassoPoly)))
            .map((st) => st.id);
          state.selectedPage = matched.length > 0 ? pageNum : null;
          state.selectedStrokeIds = matched;
          updateSelectionBar();
        }
        state.lassoPoly = [];
        redrawInkForPage(pageNum);
        return;
      }

      if (state.activeStroke) {
        const finished = state.activeStroke;
        state.activeStroke = null;
        const pStrokes = getStrokesForPage(pageNum);
        const cur = pStrokes[state.activeLayerId] || [];
        commitStrokesForPage(pageNum, { ...pStrokes, [state.activeLayerId]: [...cur, finished] });
      }
    };

    canvas.addEventListener('pointerup', onFinishPointer);
    canvas.addEventListener('pointercancel', onFinishPointer);
  }

  // =========================================================================
  // 8. 上部ペンツールバー・カラー・レイヤー UI 更新
  // =========================================================================
  function setPenTool(tool) {
    state.pen.tool = tool;
    document.querySelectorAll('#toolGrid .tb-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tool === tool);
    });
    $('snipHintBanner').classList.toggle('hidden', tool !== 'snipCard');
    updatePxBadge();
  }

  function updatePxBadge() {
    const isHl = state.pen.tool === 'highlighter' || state.pen.tool === 'memoryMarker';
    $('labelCurrentPx').textContent = isHl ? `${state.pen.highlighterWidth}px` : `${state.pen.penWidth}px`;
  }

  function renderColorPalette() {
    const wrap = $('colorPalette');
    wrap.innerHTML = '';
    const custom = (state.userData && state.userData.customColors) || [];
    const colors = [...PRESET_COLORS, ...custom];
    for (const hex of colors) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `color-dot${state.pen.color.toLowerCase() === hex.toLowerCase() ? ' active' : ''}`;
      btn.style.backgroundColor = hex;
      btn.title = hex;
      btn.addEventListener('click', () => {
        state.pen.color = hex;
        renderColorPalette();
      });
      wrap.appendChild(btn);
    }
  }

  function renderLayerList() {
    if (!state.userData) return;
    const active = state.userData.layers.find((l) => l.id === state.activeLayerId) || state.userData.layers[0];
    if (active) {
      const shortName = active.name.length > 9 ? `${active.name.slice(0, 9)}…` : active.name;
      $('labelActiveLayer').textContent = shortName;
    }

    const wrap = $('layerList');
    wrap.innerHTML = '';
    for (const layer of state.userData.layers) {
      const item = document.createElement('div');
      item.className = `layer-item${layer.id === state.activeLayerId ? ' active' : ''}`;
      item.innerHTML = `
        <span class="layer-name">${escapeHtml(layer.name)}</span>
        <div class="layer-actions">
          <button class="layer-icon-btn btn-vis" type="button" title="表示切替">${layer.visible ? '👁️' : '🙈'}</button>
          <button class="layer-icon-btn btn-lock" type="button" title="ロック切替">${layer.locked ? '🔒' : '🔓'}</button>
          <button class="layer-icon-btn btn-clr" type="button" title="現在ページをクリア">クリア</button>
          ${state.userData.layers.length > 1 ? '<button class="layer-icon-btn btn-del" type="button" title="レイヤー削除">🗑</button>' : ''}
        </div>
      `;
      item.addEventListener('click', () => {
        state.activeLayerId = layer.id;
        renderLayerList();
      });
      item.querySelector('.btn-vis').addEventListener('click', (e) => {
        e.stopPropagation();
        layer.visible = !layer.visible;
        persistUserData();
        renderLayerList();
        redrawAllVisibleInks();
      });
      item.querySelector('.btn-lock').addEventListener('click', (e) => {
        e.stopPropagation();
        layer.locked = !layer.locked;
        persistUserData();
        renderLayerList();
      });
      item.querySelector('.btn-clr').addEventListener('click', (e) => {
        e.stopPropagation();
        if (!confirm(`P.${state.currentPage}の「${layer.name}」の書き込みを消去しますか？`)) return;
        const pStrokes = getStrokesForPage(state.currentPage);
        commitStrokesForPage(state.currentPage, { ...pStrokes, [layer.id]: [] });
      });
      const delBtn = item.querySelector('.btn-del');
      if (delBtn) {
        delBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          if (!confirm(`レイヤー「${layer.name}」自体を削除しますか？`)) return;
          state.userData.layers = state.userData.layers.filter((l) => l.id !== layer.id);
          if (state.activeLayerId === layer.id) state.activeLayerId = state.userData.layers[0].id;
          persistUserData();
          renderLayerList();
          redrawAllVisibleInks();
        });
      }
      wrap.appendChild(item);
    }
  }

  function renderTocList() {
    const wrap = $('tocList');
    const toc = (state.userData && state.userData.pack && state.userData.pack.toc) || [];
    wrap.innerHTML = '';
    if (toc.length === 0) {
      wrap.innerHTML = '<div class="muted-text" style="padding:10px;">「CBT/管理」タブから教材パック（JSON）を適用すると単元目次が表示されます。</div>';
      return;
    }
    for (const item of toc) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `toc-item${state.currentPage === item.page ? ' active' : ''}`;
      btn.innerHTML = `<span>${escapeHtml(item.title)}</span><span>P.${item.page}</span>`;
      btn.addEventListener('click', () => {
        scrollToPage(item.page, 'smooth');
        $('tocOverlay').classList.add('hidden');
      });
      wrap.appendChild(btn);
    }
  }

  // =========================================================================
  // 9. 右パネル タブ1：単語・用語マスター
  // =========================================================================
  function getAllFlashcards() {
    if (!state.userData) return [];
    const packCards = (state.userData.pack && state.userData.pack.flashcards) || [];
    const customCards = state.userData.customFlashcards || [];
    return [...packCards, ...customCards];
  }

  function getFilteredFlashcards() {
    const all = getAllFlashcards();
    const prog = (state.userData && state.userData.cardProgress) || {};
    const now = Date.now();
    return all
      .filter((c) => {
        if (state.fcCategory !== 'ALL' && c.category !== state.fcCategory) return false;
        if (state.fcNearPage && Math.abs(c.page - state.currentPage) > 3) return false;
        return true;
      })
      .sort((a, b) => {
        const sc = (p) => {
          if (!p) return 1;
          if (p.status === 'Again') return 0;
          if (new Date(p.nextReviewDate).getTime() <= now) return 2;
          if (p.status === 'Review') return 3;
          return 4;
        };
        return sc(prog[a.id]) - sc(prog[b.id]);
      });
  }

  function renderFlashcardsUI() {
    if (!state.userData) return;
    const all = getAllFlashcards();
    const prog = state.userData.cardProgress || {};
    const mastered = all.filter((c) => prog[c.id] && prog[c.id].status === 'Perfect').length;
    const rate = all.length ? Math.round((mastered / all.length) * 100) : 0;

    $('fcMasteredRate').textContent = `${rate}%`;
    $('fcMasteredFraction').textContent = `(${mastered}/${all.length})`;
    $('labelFcNearPage').textContent = `現在ページ (P.${state.currentPage}) の前後3ページのみ絞り込む`;

    document.querySelectorAll('.mini-tab').forEach((b) => {
      b.classList.toggle('active', b.dataset.fcmode === state.fcMode);
    });

    const cats = ['ALL', ...Array.from(new Set(all.map((c) => c.category)))];
    const sel = $('selectFcCategory');
    sel.innerHTML = cats
      .map((cat) => `<option value="${escapeHtml(cat)}">${cat === 'ALL' ? 'すべての単元' : escapeHtml(cat)}</option>`)
      .join('');
    sel.value = cats.includes(state.fcCategory) ? state.fcCategory : 'ALL';

    $('fcFilterBox').classList.toggle('hidden', state.fcMode === 'create');
    $('fcCardView').classList.toggle('hidden', state.fcMode !== 'flashcard');
    $('fcQuizView').classList.toggle('hidden', state.fcMode !== 'quiz');
    $('fcCreateForm').classList.toggle('hidden', state.fcMode !== 'create');

    if (state.fcMode === 'create') {
      if (state.pendingSnip) {
        $('pendingSnipPreview').classList.remove('hidden');
        $('btnClearPendingSnip').classList.remove('hidden');
        $('pendingSnipImg').src = state.pendingSnip.imageBase64;
      } else {
        $('pendingSnipPreview').classList.add('hidden');
        $('btnClearPendingSnip').classList.add('hidden');
      }
      return;
    }

    const list = getFilteredFlashcards();
    if (list.length === 0) {
      $('fcEmptyNotice').classList.remove('hidden');
      $('fcActiveWrap').classList.add('hidden');
      $('fcQuizCard').classList.add('hidden');
      $('fcQuizOptions').innerHTML = '';
      $('btnFcQuizNext').classList.add('hidden');
      return;
    }

    const idx = state.fcIdx % list.length;
    const card = list[idx];

    if (state.fcMode === 'flashcard') {
      $('fcEmptyNotice').classList.add('hidden');
      $('fcActiveWrap').classList.remove('hidden');
      $('fcCardCategory').textContent = card.category;
      $('fcCardCounter').textContent = `${idx + 1} / ${list.length}`;
      $('fcSideText').textContent = state.fcFlipped ? '裏面（解説・答え）' : '表面（用語・問題）';
      $('fcCardBody').textContent = state.fcFlipped ? card.back : card.front;
      $('btnFcJumpPage').textContent = `📖 P.${card.page} を確認`;
      $('btnFcJumpPage').onclick = (e) => {
        e.stopPropagation();
        scrollToPage(card.page, 'smooth');
      };
      const img = $('fcCardImage');
      if (!state.fcFlipped && card.imageBase64) {
        img.src = card.imageBase64;
        img.classList.remove('hidden');
      } else {
        img.classList.add('hidden');
      }
    } else if (state.fcMode === 'quiz') {
      $('fcQuizCard').classList.remove('hidden');
      $('fcQuizPrompt').textContent = card.front;
      $('btnQuizJumpPage').textContent = `📖 P.${card.page}`;
      $('btnQuizJumpPage').onclick = () => scrollToPage(card.page, 'smooth');

      if (state.fcQuizChoice === null && state.fcQuizOptionsCache.cardId !== card.id) {
        const others = all
          .filter((c) => c.id !== card.id)
          .map((c) => c.back)
          .sort(() => Math.random() - 0.5)
          .slice(0, 3);
        const opts = [card.back, ...others].sort(() => Math.random() - 0.5);
        state.fcQuizOptionsCache = { cardId: card.id, options: opts };
      }

      const optsWrap = $('fcQuizOptions');
      optsWrap.innerHTML = '';
      for (const opt of state.fcQuizOptionsCache.options || []) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'quiz-opt-btn';
        btn.textContent = opt;
        if (state.fcQuizChoice !== null) {
          btn.disabled = true;
          if (opt === card.back) btn.classList.add('correct');
          else if (opt === state.fcQuizChoice) btn.classList.add('wrong');
        }
        btn.addEventListener('click', () => {
          state.fcQuizChoice = opt;
          updateCardProgress(card.id, opt === card.back ? 'Perfect' : 'Again');
          renderFlashcardsUI();
        });
        optsWrap.appendChild(btn);
      }
      $('btnFcQuizNext').classList.toggle('hidden', state.fcQuizChoice === null);
    }
  }

  function updateCardProgress(cardId, status) {
    if (!state.userData) return;
    const days = status === 'Perfect' ? 7 : status === 'Review' ? 2 : 0;
    const prev = state.userData.cardProgress[cardId];
    state.userData.cardProgress[cardId] = {
      status,
      lastReviewed: new Date().toISOString(),
      nextReviewDate: new Date(Date.now() + days * 86400000).toISOString(),
      reviewCount: (prev ? prev.reviewCount : 0) + 1,
    };
    persistUserData();
  }

  // =========================================================================
  // 10. 右パネル タブ2：無限問題生成・スクラッチパッド・シャッフル演習
  // =========================================================================
  function renderGeneratorUI() {
    if (!state.userData) return;
    document.querySelectorAll('[data-genmode]').forEach((b) => {
      b.classList.toggle('active', b.dataset.genmode === state.genMode);
    });
    $('genCalcView').classList.toggle('hidden', state.genMode !== 'calc');
    $('genShuffleView').classList.toggle('hidden', state.genMode !== 'shuffle');

    const gens = (state.userData.pack && state.userData.pack.generators) || [];
    if (state.genMode === 'calc') {
      if (gens.length === 0) {
        $('genEmptyNotice').classList.remove('hidden');
        $('genActiveWrap').classList.add('hidden');
        return;
      }
      $('genEmptyNotice').classList.add('hidden');
      $('genActiveWrap').classList.remove('hidden');

      const sel = $('selectGenerator');
      sel.innerHTML = gens
        .map((g) => `<option value="${escapeHtml(g.id)}">【${escapeHtml(g.category)}】${escapeHtml(g.title)}</option>`)
        .join('');
      if (!gens.some((g) => g.id === state.selectedGenId)) state.selectedGenId = gens[0].id;
      sel.value = state.selectedGenId;

      if (!state.currentProblem || state.currentProblem.generator.id !== state.selectedGenId) {
        regenerateCalcProblem();
      }
    } else {
      renderShuffleUI();
    }
  }

  function regenerateCalcProblem() {
    const gens = (state.userData && state.userData.pack && state.userData.pack.generators) || [];
    const target = gens.find((g) => g.id === state.selectedGenId) || gens[0];
    if (!target) return;
    const prob = generateProblem(target);
    state.currentProblem = prob;
    $('genCategoryBadge').textContent = target.category;
    $('btnGenJumpPage').textContent = `📖 解説 P.${target.page}`;
    $('btnGenJumpPage').onclick = () => scrollToPage(target.page, 'smooth');
    $('genQuestionText').textContent = prob.questionText;
    $('labelGenUnit').textContent = target.answerUnit || '';
    $('inputGenAnswer').value = '';
    $('genJudgeBox').classList.add('hidden');
  }

  function renderShuffleUI() {
    const all = (state.userData && state.userData.pack && state.userData.pack.shuffleQuestions) || [];
    const wrongIds = (state.userData && state.userData.wrongShuffleIds) || [];
    $('labelWeakCount').textContent = `🔥 弱点克服モード（誤答のみ: ${wrongIds.length}問）`;

    const list = state.shufWeakOnly ? all.filter((q) => wrongIds.includes(q.id)) : all;
    if (list.length === 0) {
      $('shuffleActiveWrap').classList.add('hidden');
      $('shuffleEmptyNotice').classList.remove('hidden');
      $('shuffleEmptyNotice').textContent = state.shufWeakOnly
        ? '誤答履歴の問題はすべて克服済みです！🎉'
        : '教材パックに流れ図・VBA演習問題が含まれていません。';
      return;
    }

    $('shuffleEmptyNotice').classList.add('hidden');
    $('shuffleActiveWrap').classList.remove('hidden');

    const q = list[state.shufIdx % list.length];
    $('shufCategory').textContent = q.category;
    $('btnShufJumpPage').textContent = `📖 P.${q.page}`;
    $('btnShufJumpPage').onclick = () => scrollToPage(q.page, 'smooth');
    $('shufTitle').textContent = q.title;
    $('shufPrompt').textContent = q.prompt;

    const codeEl = $('shufCode');
    if (q.codeSnippet) {
      codeEl.textContent = q.codeSnippet;
      codeEl.classList.remove('hidden');
    } else {
      codeEl.classList.add('hidden');
    }

    if (state.shufSelectedOpt === null && state.shufOptionsCache.qid !== `${q.id}_${state.shufIdx}`) {
      state.shufOptionsCache = {
        qid: `${q.id}_${state.shufIdx}`,
        options: [...q.options].sort(() => Math.random() - 0.5),
      };
    }

    const optsWrap = $('shufOptions');
    optsWrap.innerHTML = '';
    for (const opt of state.shufOptionsCache.options || []) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'quiz-opt-btn mono';
      btn.textContent = opt;
      if (state.shufSelectedOpt !== null) {
        btn.disabled = true;
        if (opt === q.correctAnswer) btn.classList.add('correct');
        else if (opt === state.shufSelectedOpt) btn.classList.add('wrong');
      }
      btn.addEventListener('click', () => {
        state.shufSelectedOpt = opt;
        const ok = opt === q.correctAnswer;
        const set = new Set(state.userData.wrongShuffleIds || []);
        if (ok) set.delete(q.id);
        else set.add(q.id);
        state.userData.wrongShuffleIds = Array.from(set);
        persistUserData();
        renderShuffleUI();
      });
      optsWrap.appendChild(btn);
    }

    const expEl = $('shufExplanation');
    if (state.shufSelectedOpt !== null) {
      expEl.innerHTML = `<div><strong>解説：</strong>${escapeHtml(q.explanation)}</div>`;
      expEl.classList.remove('hidden');
      $('btnShufNext').classList.remove('hidden');
    } else {
      expEl.classList.add('hidden');
      $('btnShufNext').classList.add('hidden');
    }
  }

  function initScratchpad() {
    const pad = $('scratchpadCanvas');
    pad.addEventListener('contextmenu', (e) => e.preventDefault());
    const getPos = (e) => {
      const r = pad.getBoundingClientRect();
      return {
        x: (e.clientX - r.left) * (pad.width / r.width),
        y: (e.clientY - r.top) * (pad.height / r.height),
      };
    };
    pad.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      try { pad.setPointerCapture(e.pointerId); } catch {}
      state.padDrawing = true;
      const p = getPos(e);
      const ctx = pad.getContext('2d');
      ctx.strokeStyle = state.padColor;
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
    });
    pad.addEventListener('pointermove', (e) => {
      if (!state.padDrawing) return;
      e.preventDefault();
      const events = typeof e.getCoalescedEvents === 'function' ? e.getCoalescedEvents() : [e];
      const ctx = pad.getContext('2d');
      for (const ev of events) {
        const p = getPos(ev);
        ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
    });
    const endPad = () => { state.padDrawing = false; };
    pad.addEventListener('pointerup', endPad);
    pad.addEventListener('pointercancel', endPad);

    $('btnClearPad').addEventListener('click', () => {
      pad.getContext('2d').clearRect(0, 0, pad.width, pad.height);
    });
    document.querySelectorAll('.pad-color').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.padColor = btn.dataset.padcolor;
        document.querySelectorAll('.pad-color').forEach((b) => b.classList.toggle('active', b === btn));
      });
    });
  }

  // =========================================================================
  // 11. 右パネル タブ3：CBT模擬試験・弱点分析SVGレーダー・パック/バックアップ
  // =========================================================================
  function formatTimer(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function renderRadarSvg(scores) {
    const entries = Object.entries(scores);
    if (entries.length < 3) {
      return '<div class="muted-box">CBT模擬試験を1回以上実施すると分野別レーダーチャートが表示されます。</div>';
    }
    const size = 224;
    const cx = size / 2;
    const cy = size / 2;
    const r = size * 0.31;
    const n = entries.length;
    const pt = (i, ratio) => {
      const a = (Math.PI * 2 * i) / n - Math.PI / 2;
      return { x: cx + r * ratio * Math.cos(a), y: cy + r * ratio * Math.sin(a) };
    };

    const grids = [0.25, 0.5, 0.75, 1]
      .map((lv) => {
        const pts = entries.map((_, i) => {
          const p = pt(i, lv);
          return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
        }).join(' ');
        return `<polygon points="${pts}" fill="none" stroke="#e2e8f0" stroke-width="1"/>`;
      })
      .join('');

    const axes = entries
      .map(([lbl, val], i) => {
        const o = pt(i, 1);
        const l = pt(i, 1.28);
        const short = lbl.length > 7 ? `${lbl.slice(0, 7)}…` : lbl;
        return `
          <line x1="${cx}" y1="${cy}" x2="${o.x.toFixed(1)}" y2="${o.y.toFixed(1)}" stroke="#cbd5e1" stroke-width="1"/>
          <text x="${l.x.toFixed(1)}" y="${l.y.toFixed(1)}" text-anchor="middle" dominant-baseline="middle" fill="#475569" font-size="9" font-weight="700">${escapeHtml(short)}</text>
          <text x="${l.x.toFixed(1)}" y="${(l.y + 11).toFixed(1)}" text-anchor="middle" dominant-baseline="middle" fill="#2563eb" font-size="9" font-weight="800">${val}%</text>
        `;
      })
      .join('');

    const dataPts = entries.map(([, val], i) => pt(i, Math.max(0, Math.min(100, val)) / 100));
    const poly = dataPts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
    const dots = dataPts.map((p) => `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3.5" fill="#2563eb"/>`).join('');

    return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="overflow:visible;">${grids}${axes}<polygon points="${poly}" fill="rgba(37,99,235,0.22)" stroke="#2563eb" stroke-width="2"/>${dots}</svg>`;
  }

  function renderCbtUI() {
    if (!state.userData) return;
    document.querySelectorAll('[data-cbtview]').forEach((b) => {
      b.classList.toggle('active', b.dataset.cbtview === state.cbtView);
    });
    $('cbtExamView').classList.toggle('hidden', state.cbtView !== 'exam');
    $('cbtDashboardView').classList.toggle('hidden', state.cbtView !== 'dashboard');
    $('cbtDataView').classList.toggle('hidden', state.cbtView !== 'data');

    if (state.cbtView === 'exam') {
      const exams = (state.userData.pack && state.userData.pack.cbtExams) || [];
      if (exams.length === 0) {
        $('cbtEmptyNotice').classList.remove('hidden');
        $('cbtActiveWrap').classList.add('hidden');
        return;
      }
      $('cbtEmptyNotice').classList.add('hidden');
      $('cbtActiveWrap').classList.remove('hidden');

      const sel = $('selectCbtExam');
      sel.innerHTML = exams.map((ex) => `<option value="${escapeHtml(ex.examId)}">${escapeHtml(ex.title)}</option>`).join('');
      if (!exams.some((e) => e.examId === state.selectedExamId)) state.selectedExamId = exams[0].examId;
      sel.value = state.selectedExamId;
      sel.disabled = state.examRunning;

      $('btnStartExam').classList.toggle('hidden', state.examRunning);
      $('btnFinishExam').classList.toggle('hidden', !state.examRunning);

      const timerEl = $('labelExamTimer');
      timerEl.textContent = formatTimer(state.examRemainingSec);
      timerEl.classList.toggle('danger', state.examRemainingSec < 300);

      const summary = $('cbtScoreSummary');
      if (state.examGradedResult) {
        summary.classList.remove('hidden');
        summary.innerHTML = `
          <div>
            <div class="alert-title">採点結果：${state.examGradedResult.score}点</div>
            <div class="alert-sub">正解数 ${state.examGradedResult.correctCount} / ${state.examGradedResult.totalQuestions}問</div>
          </div>
          <strong style="font-size:20px;">${state.examGradedResult.score}点</strong>
        `;
      } else {
        summary.classList.add('hidden');
      }

      const activeExam = exams.find((e) => e.examId === state.selectedExamId) || exams[0];
      const qList = $('cbtQuestionList');
      qList.innerHTML = '';
      const defChoices = ['ア', 'イ', 'ウ', 'エ', 'オ', 'カ', 'キ', 'ク', 'ケ', 'コ', 'サ', 'シ'];

      for (const q of activeExam.questions) {
        const val = state.examAnswers[q.no] || '';
        const isFlag = state.examFlagged.has(q.no);
        const isGraded = state.examGradedResult !== null;
        const isOk = isGraded && normalizeAnswer(val) === normalizeAnswer(q.answer);

        const item = document.createElement('div');
        item.className = `cbt-q-item${isGraded ? (isOk ? ' ok' : ' ng') : isFlag ? ' flagged' : ''}`;

        const top = document.createElement('div');
        top.className = 'cbt-q-top';

        const qBtn = document.createElement('button');
        qBtn.type = 'button';
        qBtn.className = 'link-btn';
        qBtn.style.color = '#1e293b';
        qBtn.innerHTML = `<strong>${escapeHtml(q.label || `問${q.no}`)}</strong> <span class="muted-text">(${escapeHtml(q.category)})</span>`;
        qBtn.addEventListener('click', () => scrollToPage(q.refPage, 'smooth'));

        const ctrl = document.createElement('div');
        ctrl.className = 'cbt-q-controls';

        if (q.inputType === 'text') {
          const inp = document.createElement('input');
          inp.type = 'text';
          inp.className = 'text-input mono';
          inp.style.width = '76px';
          inp.value = val;
          inp.disabled = isGraded;
          inp.addEventListener('input', () => { state.examAnswers[q.no] = inp.value; });
          ctrl.appendChild(inp);
        } else {
          const s = document.createElement('select');
          s.className = 'select-input';
          s.style.width = '64px';
          s.style.padding = '4px 6px';
          s.disabled = isGraded;
          const opts = [''].concat(q.choices || defChoices);
          s.innerHTML = opts.map((ch) => `<option value="${escapeHtml(ch)}">${ch || '--'}</option>`).join('');
          s.value = val;
          s.addEventListener('change', () => { state.examAnswers[q.no] = s.value; });
          ctrl.appendChild(s);
        }

        const flg = document.createElement('button');
        flg.type = 'button';
        flg.className = 'layer-icon-btn';
        flg.textContent = isFlag ? '🚩' : '🏳️';
        flg.title = '見直しフラグ';
        flg.addEventListener('click', () => {
          if (state.examFlagged.has(q.no)) state.examFlagged.delete(q.no);
          else state.examFlagged.add(q.no);
          renderCbtUI();
        });
        ctrl.appendChild(flg);

        top.appendChild(qBtn);
        top.appendChild(ctrl);
        item.appendChild(top);

        if (isGraded && !isOk) {
          const exp = document.createElement('div');
          exp.className = 'cbt-q-explain';
          exp.innerHTML = `<span>正解：<strong>${escapeHtml(q.answer)}</strong> ／ ${escapeHtml(q.explanation)}</span>`;
          const jmp = document.createElement('button');
          jmp.type = 'button';
          jmp.className = 'link-btn';
          jmp.textContent = `P.${q.refPage}`;
          jmp.addEventListener('click', () => scrollToPage(q.refPage, 'smooth'));
          exp.appendChild(jmp);
          item.appendChild(exp);
        }
        qList.appendChild(item);
      }
    } else if (state.cbtView === 'dashboard') {
      const allCards = getAllFlashcards();
      const prog = state.userData.cardProgress || {};
      const mastered = allCards.filter((c) => prog[c.id] && prog[c.id].status === 'Perfect').length;
      const mRate = allCards.length ? Math.round((mastered / allCards.length) * 100) : 0;

      $('dashStudyMin').textContent = String(Math.floor(((state.activeBook && state.activeBook.studySeconds) || 0) / 60));
      $('dashMasteredRate').textContent = String(mRate);

      const sums = {};
      for (const h of state.userData.examHistory || []) {
        for (const [cat, sc] of Object.entries(h.categoryScores || {})) {
          if (!sums[cat]) sums[cat] = { sum: 0, cnt: 0 };
          sums[cat].sum += sc;
          sums[cat].cnt += 1;
        }
      }
      const agg = {};
      for (const [cat, v] of Object.entries(sums)) agg[cat] = Math.round(v.sum / v.cnt);
      $('radarChartContainer').innerHTML = renderRadarSvg(agg);

      const weak = Object.entries(agg).filter(([, s]) => s < 70);
      const weakBox = $('weakCategoriesBox');
      if (weak.length > 0) {
        weakBox.classList.remove('hidden');
        weakBox.innerHTML = '<div class="alert-title">⚠️ 要復習単元（正答率70%未満）</div>';
        for (const [cat, sc] of weak) {
          const row = document.createElement('div');
          row.className = 'weak-row';
          row.innerHTML = `<strong>${escapeHtml(cat)} (${sc}%)</strong>`;
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'link-btn';
          btn.textContent = '類題ドリルへ →';
          btn.addEventListener('click', () => switchDrawerTab('generator'));
          row.appendChild(btn);
          weakBox.appendChild(row);
        }
      } else {
        weakBox.classList.add('hidden');
      }

      const histBox = $('examHistoryBox');
      const hist = state.userData.examHistory || [];
      if (hist.length > 0) {
        histBox.innerHTML = '<div class="section-label">CBT実施履歴</div>' + hist.slice(0, 5).map((h) => `
          <div class="history-row">
            <div>
              <strong>${escapeHtml(h.title)}</strong>
              <div class="muted-text">${new Date(h.executedAt).toLocaleString('ja-JP')}</div>
            </div>
            <strong style="color:#2563eb;font-family:monospace;">${h.score}点</strong>
          </div>
        `).join('');
      } else {
        histBox.innerHTML = '';
      }
    }
  }

  function startCbtExam() {
    const exams = (state.userData && state.userData.pack && state.userData.pack.cbtExams) || [];
    const ex = exams.find((e) => e.examId === state.selectedExamId) || exams[0];
    if (!ex) return;
    state.examAnswers = {};
    state.examFlagged = new Set();
    state.examGradedResult = null;
    state.examRemainingSec = ex.timeLimitMinutes * 60;
    state.examRunning = true;
    clearInterval(state.examTimerId);
    state.examTimerId = setInterval(() => {
      state.examRemainingSec -= 1;
      if (state.examRemainingSec <= 0) {
        state.examRemainingSec = 0;
        finishCbtExam();
      } else {
        const el = $('labelExamTimer');
        el.textContent = formatTimer(state.examRemainingSec);
        el.classList.toggle('danger', state.examRemainingSec < 300);
      }
    }, 1000);
    scrollToPage(ex.startPage, 'smooth');
    renderCbtUI();
  }

  function finishCbtExam() {
    clearInterval(state.examTimerId);
    state.examRunning = false;
    const exams = (state.userData && state.userData.pack && state.userData.pack.cbtExams) || [];
    const ex = exams.find((e) => e.examId === state.selectedExamId) || exams[0];
    if (!ex) return;

    let okCount = 0;
    const catStats = {};
    const wrongNos = [];
    for (const q of ex.questions) {
      if (!catStats[q.category]) catStats[q.category] = { ok: 0, total: 0 };
      catStats[q.category].total += 1;
      if (normalizeAnswer(state.examAnswers[q.no]) === normalizeAnswer(q.answer)) {
        okCount += 1;
        catStats[q.category].ok += 1;
      } else {
        wrongNos.push(q.no);
      }
    }
    const categoryScores = {};
    for (const [cat, v] of Object.entries(catStats)) {
      categoryScores[cat] = Math.round((v.ok / Math.max(1, v.total)) * 100);
    }
    const score = Math.round((okCount / Math.max(1, ex.questions.length)) * 100);
    const result = {
      examId: ex.examId,
      title: ex.title,
      executedAt: new Date().toISOString(),
      score,
      totalQuestions: ex.questions.length,
      correctCount: okCount,
      categoryScores,
      incorrectQuestions: wrongNos,
    };
    state.examGradedResult = result;
    state.userData.examHistory = [result, ...(state.userData.examHistory || [])];
    persistUserData();
    renderCbtUI();
    showToast(`採点完了：${score}点！`);
  }

  function applyPack(pack) {
    if (!state.userData) {
      alert('先にPDFファイルを1冊開いてから教材パックを適用してください。');
      return;
    }
    state.userData.pack = pack;
    state.currentProblem = null;
    persistUserData();
    renderTocList();
    renderFlashcardsUI();
    renderGeneratorUI();
    renderCbtUI();
    showToast(`教材パック「${(pack.meta && pack.meta.title) || '読込完了'}」を適用しました`);
  }

  // =========================================================================
  // 12. 全体UI同期・タブ切替・開閉
  // =========================================================================
  function toggleDrawerOpen(forceVal) {
    state.drawerOpen = typeof forceVal === 'boolean' ? forceVal : !state.drawerOpen;
    $('sideDrawer').classList.toggle('hidden', !state.drawerOpen);
    $('btnToggleDrawer').textContent = state.drawerOpen ? '学習パネルを隠す' : '学習パネルを開く';
    $('btnToggleFloating').classList.toggle('hidden', !state.drawerOpen);
  }

  function switchDrawerTab(tabId) {
    state.activeTab = tabId;
    document.querySelectorAll('.drawer-tab').forEach((b) => {
      b.classList.toggle('active', b.dataset.tab === tabId);
    });
    ['flashcards', 'generator', 'cbt'].forEach((id) => {
      const panel = $(`tab-${id}`);
      panel.classList.toggle('hidden', !state.userData || id !== tabId);
    });
    $('drawerBody').scrollTop = 0;
    if (state.userData) {
      if (tabId === 'flashcards') renderFlashcardsUI();
      else if (tabId === 'generator') renderGeneratorUI();
      else if (tabId === 'cbt') renderCbtUI();
    }
  }

  function updateBookLoadedUI() {
    const loaded = Boolean(state.pdfDoc && state.userData && state.activeBook);
    $('headerBookTitle').textContent = loaded ? state.activeBook.title : '汎用デジタル教科書';
    $('emptyViewerState').classList.toggle('hidden', loaded);
    $('pagesFlow').classList.toggle('hidden', !loaded);
    $('drawerNoBookNotice').classList.toggle('hidden', loaded);
    renderColorPalette();
    renderLayerList();
    switchDrawerTab(state.activeTab);
    renderTocList();
  }

  // =========================================================================
  // 13. イベントバインディング & 起動
  // =========================================================================
  function bindEvents() {
    // スクロール監視（連続ページ表示の現在ページ追従＆遅延描画）
    $('viewerScroll').addEventListener('scroll', scheduleVisiblePagesCheck, { passive: true });
    window.addEventListener('resize', scheduleVisiblePagesCheck, { passive: true });
    window.addEventListener('orientationchange', () => {
      closePopovers();
      setTimeout(scheduleVisiblePagesCheck, 250);
    });

    // ヘッダー操作
    $('btnOpenShelf').addEventListener('click', () => {
      closePopovers();
      refreshBookshelf();
      $('bookshelfModal').classList.remove('hidden');
    });
    $('btnEmptyOpenShelf').addEventListener('click', () => {
      refreshBookshelf();
      $('bookshelfModal').classList.remove('hidden');
    });
    $('btnCloseShelf').addEventListener('click', () => $('bookshelfModal').classList.add('hidden'));

    $('btnToggleDrawer').addEventListener('click', () => toggleDrawerOpen());
    $('btnToggleFloating').addEventListener('click', () => {
      state.drawerFloating = !state.drawerFloating;
      $('sideDrawer').classList.toggle('floating', state.drawerFloating);
    });
    $('btnScrollDir').addEventListener('click', toggleScrollDirection);

    $('btnToggleToc').addEventListener('click', () => $('tocOverlay').classList.toggle('hidden'));
    $('btnCloseToc').addEventListener('click', () => $('tocOverlay').classList.add('hidden'));
    $('btnPrevPage').addEventListener('click', () => scrollToPage(state.currentPage - 1, 'smooth'));
    $('btnNextPage').addEventListener('click', () => scrollToPage(state.currentPage + 1, 'smooth'));
    $('inputPageNum').addEventListener('change', (e) => {
      const p = parseInt(e.target.value, 10);
      if (!Number.isNaN(p)) scrollToPage(p, 'smooth');
    });
    $('btnZoomOut').addEventListener('click', () => applyScaleToAllSlots(state.scale - 0.15));
    $('btnZoomIn').addEventListener('click', () => applyScaleToAllSlots(state.scale + 0.15));

    // 本棚ドラッグ＆ドロップ
    const dz = $('dropZone');
    dz.addEventListener('click', () => $('inputPdfFile').click());
    dz.addEventListener('dragover', (e) => { e.preventDefault(); dz.classList.add('dragover'); });
    dz.addEventListener('dragleave', () => dz.classList.remove('dragover'));
    dz.addEventListener('drop', (e) => {
      e.preventDefault();
      dz.classList.remove('dragover');
      const f = e.dataTransfer.files && e.dataTransfer.files[0];
      if (f && f.type === 'application/pdf') handlePdfFileSelect(f);
    });
    $('inputPdfFile').addEventListener('change', (e) => {
      const f = e.target.files && e.target.files[0];
      if (f) handlePdfFileSelect(f);
      e.target.value = '';
    });

    // 上部独立ペンツールバー
    $('btnUndo').addEventListener('click', () => {
      const pk = pageKeyOf(state.currentPage);
      const u = state.undoStacks[pk];
      if (!u || u.length === 0) return;
      const prev = u.pop();
      if (!state.redoStacks[pk]) state.redoStacks[pk] = [];
      state.redoStacks[pk].push(JSON.parse(JSON.stringify(state.userData.strokes[pk] || {})));
      state.userData.strokes[pk] = prev;
      persistUserData();
      updateHistoryButtons();
      redrawInkForPage(state.currentPage);
    });

    $('btnRedo').addEventListener('click', () => {
      const pk = pageKeyOf(state.currentPage);
      const r = state.redoStacks[pk];
      if (!r || r.length === 0) return;
      const next = r.pop();
      if (!state.undoStacks[pk]) state.undoStacks[pk] = [];
      state.undoStacks[pk].push(JSON.parse(JSON.stringify(state.userData.strokes[pk] || {})));
      state.userData.strokes[pk] = next;
      persistUserData();
      updateHistoryButtons();
      redrawInkForPage(state.currentPage);
    });

    document.querySelectorAll('#toolGrid .tb-btn').forEach((btn) => {
      btn.addEventListener('click', () => setPenTool(btn.dataset.tool));
    });

    $('btnMemoryHideToggle').addEventListener('click', () => {
      state.pen.memoryHideMode = !state.pen.memoryHideMode;
      const btn = $('btnMemoryHideToggle');
      btn.textContent = state.pen.memoryHideMode ? '🟥 赤シート: ON' : '🟥 赤シート: OFF';
      btn.classList.toggle('on', state.pen.memoryHideMode);
      state.revealedMemoryIds.clear();
      redrawAllVisibleInks();
    });

    // 画面全体でのペンホバー検知（余白付近にペンがある時も指スクロールを遮断）
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'pen') notifyPenPresence(true);
    }, { passive: true });
    window.addEventListener('pointerup', (e) => {
      if (e.pointerType === 'pen') state.lastPenActiveTime = Date.now();
    }, { passive: true });

    // PDF周囲のグレー余白部分でも「画面ロック中」または「ペン検知中」の指スクロール暴発を防止
    const viewerScrollEl = $('viewerScroll');
    viewerScrollEl.addEventListener('touchstart', (e) => {
      if (state.pen.palmMode === 'lock' || isPenGuardActive()) {
        e.preventDefault();
      }
    }, { passive: false });
    viewerScrollEl.addEventListener('touchmove', (e) => {
      if (state.pen.palmMode === 'lock' || isPenGuardActive()) {
        e.preventDefault();
      }
    }, { passive: false });

    // 3段階パーム制御モード切替：ペン専用(3重ガード) → 画面ロック(完全固定) → 指描き可
    $('btnPalmToggle').addEventListener('click', () => {
      const order = ['pen', 'lock', 'off'];
      const nextIdx = (order.indexOf(state.pen.palmMode) + 1) % order.length;
      state.pen.palmMode = order[nextIdx];
      state.pen.palmRejection = state.pen.palmMode !== 'off';
      resetTouchGestures();
      updatePalmModeButton();
      if (state.pen.palmMode === 'pen') {
        showToast('✋ ペン専用: ON（3重パームガード有効）');
      } else if (state.pen.palmMode === 'lock') {
        showToast('🔒 画面ロック: ON（指でのスクロール・拡大を完全固定）');
      } else {
        showToast('☝️ 指描き可: OFF（指でも書き込みできます）');
      }
    });
    updatePalmModeButton();

    $('btnDeleteSelected').addEventListener('click', () => {
      if (!state.selectedPage || state.selectedStrokeIds.length === 0) return;
      const p = state.selectedPage;
      const pStrokes = getStrokesForPage(p);
      const filtered = (pStrokes[state.activeLayerId] || []).filter((st) => !state.selectedStrokeIds.includes(st.id));
      state.selectedPage = null;
      state.selectedStrokeIds = [];
      updateSelectionBar();
      commitStrokesForPage(p, { ...pStrokes, [state.activeLayerId]: filtered });
    });

    // ポップオーバー開閉
    $('btnPenDetailPop').addEventListener('click', () => {
      $('layerPopover').classList.add('hidden');
      $('penDetailPopover').classList.toggle('hidden');
    });
    $('btnClosePenPop').addEventListener('click', () => $('penDetailPopover').classList.add('hidden'));

    $('btnLayerPop').addEventListener('click', () => {
      $('penDetailPopover').classList.add('hidden');
      $('layerPopPage').textContent = String(state.currentPage);
      renderLayerList();
      $('layerPopover').classList.toggle('hidden');
    });
    $('btnCloseLayerPop').addEventListener('click', () => $('layerPopover').classList.add('hidden'));

    // ペン詳細設定ポップオーバー内
    const syncPenW = (val) => {
      const v = Math.max(0.5, Math.min(40, parseFloat(val) || 2.5));
      state.pen.penWidth = v;
      $('inputPenWidthNum').value = String(v);
      $('inputPenWidthRange').value = String(Math.min(24, v));
      updatePxBadge();
    };
    $('inputPenWidthNum').addEventListener('input', (e) => syncPenW(e.target.value));
    $('inputPenWidthRange').addEventListener('input', (e) => syncPenW(e.target.value));
    $('chkLongPressSnap').addEventListener('change', (e) => { state.pen.longPressSnap = e.target.checked; });

    const syncHlW = (val) => {
      const v = Math.max(4, Math.min(60, parseInt(val, 10) || 18));
      state.pen.highlighterWidth = v;
      $('inputHlWidthNum').value = String(v);
      $('inputHlWidthRange').value = String(Math.min(48, v));
      updatePxBadge();
    };
    $('inputHlWidthNum').addEventListener('input', (e) => syncHlW(e.target.value));
    $('inputHlWidthRange').addEventListener('input', (e) => syncHlW(e.target.value));

    document.querySelectorAll('[data-hlmode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.pen.highlighterMode = btn.dataset.hlmode;
        document.querySelectorAll('[data-hlmode]').forEach((b) => b.classList.toggle('active', b === btn));
      });
    });

    document.querySelectorAll('[data-shape]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.pen.shapePreset = btn.dataset.shape;
        document.querySelectorAll('[data-shape]').forEach((b) => b.classList.toggle('active', b === btn));
      });
    });

    $('btnAddCustomColor').addEventListener('click', () => {
      const hex = $('inputCustomColor').value;
      if (state.userData && !state.userData.customColors.includes(hex)) {
        state.userData.customColors.push(hex);
        persistUserData();
      }
      state.pen.color = hex;
      renderColorPalette();
      showToast('カスタム色をパレットに追加しました');
    });

    $('btnAddLayer').addEventListener('click', () => {
      if (!state.userData) return;
      const inp = $('inputNewLayerName');
      const name = inp.value.trim() || `レイヤー${state.userData.layers.length + 1}`;
      const newId = `layer_${Date.now()}`;
      state.userData.layers.push({ id: newId, name, visible: true, locked: false });
      state.activeLayerId = newId;
      inp.value = '';
      persistUserData();
      renderLayerList();
    });

    // 右パネル3タブ
    document.querySelectorAll('.drawer-tab').forEach((btn) => {
      btn.addEventListener('click', () => switchDrawerTab(btn.dataset.tab));
    });

    // 単語タブ
    document.querySelectorAll('.mini-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.fcMode = btn.dataset.fcmode;
        state.fcQuizChoice = null;
        if (state.fcMode === 'create') $('inputFcPage').value = String(state.currentPage);
        renderFlashcardsUI();
      });
    });
    $('selectFcCategory').addEventListener('change', (e) => {
      state.fcCategory = e.target.value;
      state.fcIdx = 0;
      state.fcFlipped = false;
      state.fcQuizChoice = null;
      renderFlashcardsUI();
    });
    $('chkFcNearPage').addEventListener('change', (e) => {
      state.fcNearPage = e.target.checked;
      state.fcIdx = 0;
      renderFlashcardsUI();
    });
    $('fcFlipCard').addEventListener('click', () => {
      state.fcFlipped = !state.fcFlipped;
      renderFlashcardsUI();
    });
    document.querySelectorAll('.rate-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const list = getFilteredFlashcards();
        if (list.length === 0) return;
        const card = list[state.fcIdx % list.length];
        updateCardProgress(card.id, btn.dataset.rate);
        state.fcFlipped = false;
        state.fcIdx += 1;
        renderFlashcardsUI();
      });
    });
    $('btnFcQuizNext').addEventListener('click', () => {
      state.fcQuizChoice = null;
      state.fcIdx += 1;
      renderFlashcardsUI();
    });
    $('btnClearPendingSnip').addEventListener('click', () => {
      state.pendingSnip = null;
      renderFlashcardsUI();
    });
    $('fcCreateForm').addEventListener('submit', (e) => {
      e.preventDefault();
      if (!state.userData) return;
      const front = $('inputFcFront').value.trim();
      const back = $('inputFcBack').value.trim();
      if (!front || !back) return;
      state.userData.customFlashcards.unshift({
        id: `custom_fc_${Date.now()}`,
        front,
        back,
        category: $('inputFcCategory').value.trim() || '自作カード',
        page: parseInt($('inputFcPage').value, 10) || state.currentPage,
        imageBase64: state.pendingSnip ? state.pendingSnip.imageBase64 : null,
      });
      $('inputFcFront').value = '';
      $('inputFcBack').value = '';
      state.pendingSnip = null;
      state.fcMode = 'flashcard';
      state.fcIdx = 0;
      persistUserData();
      renderFlashcardsUI();
      showToast('単語カードを追加しました');
    });

    // 問題生成タブ
    document.querySelectorAll('[data-genmode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.genMode = btn.dataset.genmode;
        renderGeneratorUI();
      });
    });
    $('selectGenerator').addEventListener('change', (e) => {
      state.selectedGenId = e.target.value;
      regenerateCalcProblem();
    });
    $('btnRegenerate').addEventListener('click', () => regenerateCalcProblem());
    $('genAnswerForm').addEventListener('submit', (e) => {
      e.preventDefault();
      if (!state.currentProblem) return;
      const u = normalizeAnswer($('inputGenAnswer').value);
      if (!u) return;
      const c = normalizeAnswer(state.currentProblem.correctAnswer);
      const numMatch = !Number.isNaN(Number(u)) && !Number.isNaN(Number(c)) && Math.abs(Number(u) - Number(c)) < 0.005;
      const ok = u === c || numMatch;
      const box = $('genJudgeBox');
      box.className = `judge-box ${ok ? 'correct' : 'wrong'}`;
      const unit = state.currentProblem.generator.answerUnit || '';
      box.textContent = `${ok ? '✅ 正解！' : '❌ 不正解'}（正解: ${state.currentProblem.correctAnswer} ${unit}）\n${state.currentProblem.explanationText}`;
      box.classList.remove('hidden');
    });
    $('chkWeakOnly').addEventListener('change', (e) => {
      state.shufWeakOnly = e.target.checked;
      state.shufIdx = 0;
      state.shufSelectedOpt = null;
      renderShuffleUI();
    });
    $('btnShufNext').addEventListener('click', () => {
      state.shufSelectedOpt = null;
      state.shufIdx += 1;
      renderShuffleUI();
    });

    // CBT/データ管理タブ
    document.querySelectorAll('[data-cbtview]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.cbtView = btn.dataset.cbtview;
        renderCbtUI();
      });
    });
    $('selectCbtExam').addEventListener('change', (e) => {
      state.selectedExamId = e.target.value;
      state.examGradedResult = null;
      renderCbtUI();
    });
    $('btnStartExam').addEventListener('click', startCbtExam);
    $('btnFinishExam').addEventListener('click', finishCbtExam);
    $('btnCbtLoadBuiltIn').addEventListener('click', () => applyPack(JSON.parse(JSON.stringify(BUILTIN_ZENSHO_PACK))));
    $('btnApplyBuiltInPack').addEventListener('click', () => applyPack(JSON.parse(JSON.stringify(BUILTIN_ZENSHO_PACK))));
    $('btnImportPack').addEventListener('click', () => $('inputPackFile').click());
    $('inputPackFile').addEventListener('change', async (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      try {
        applyPack(JSON.parse(await f.text()));
      } catch {
        alert('JSONファイルの形式が正しくありません。');
      }
      e.target.value = '';
    });

    $('btnExportBackup').addEventListener('click', () => {
      if (!state.userData || !state.activeBook) return;
      const blob = new Blob([JSON.stringify(state.userData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `backup_${state.activeBook.title}_${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    });
    $('btnImportBackup').addEventListener('click', () => $('inputBackupFile').click());
    $('inputBackupFile').addEventListener('change', async (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f || !state.activeBook) return;
      try {
        const parsed = JSON.parse(await f.text());
        state.userData = {
          ...createEmptyUserData(state.activeBook.bookHash),
          ...parsed,
          bookHash: state.activeBook.bookHash,
        };
        await persistUserData();
        updateBookLoadedUI();
        redrawAllVisibleInks();
        showToast('バックアップからデータを復元しました');
      } catch {
        alert('バックアップの復元に失敗しました。');
      }
      e.target.value = '';
    });

    // 学習時間トラッカー
    setInterval(() => {
      if (!state.activeBook) return;
      state.activeBook.studySeconds = (state.activeBook.studySeconds || 0) + 30;
      state.activeBook.updatedAt = new Date().toISOString();
      dbPut(STORE_BOOKS, state.activeBook).catch(() => {});
    }, 30000);
  }

  // =========================================================================
  // 14. PWA インストール制御 & Service Worker 登録（オフライン動作対応）
  // =========================================================================
  let deferredInstallPrompt = null;

  function initPwaSupport() {
    const installBtn = $('btnInstallPwa');

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      if (installBtn) installBtn.classList.remove('hidden');
    });

    if (installBtn) {
      installBtn.addEventListener('click', async () => {
        if (!deferredInstallPrompt) return;
        deferredInstallPrompt.prompt();
        try {
          const { outcome } = await deferredInstallPrompt.userChoice;
          if (outcome === 'accepted') {
            showToast('📲 アプリのインストールを開始しました');
          }
        } catch {}
        deferredInstallPrompt = null;
        installBtn.classList.add('hidden');
      });
    }

    window.addEventListener('appinstalled', () => {
      deferredInstallPrompt = null;
      if (installBtn) installBtn.classList.add('hidden');
      showToast('🎉 ホーム画面にアプリがインストールされました');
    });

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('./sw.js')
        .then((reg) => {
          reg.addEventListener('updatefound', () => {
            const nw = reg.installing;
            if (!nw) return;
            nw.addEventListener('statechange', () => {
              if (nw.state === 'installed' && navigator.serviceWorker.controller) {
                showToast('✨ アプリの最新版を準備しました（再起動で反映）');
              }
            });
          });
        })
        .catch((err) => {
          console.warn('Service Worker登録スキップ:', err);
        });
    }
  }

  // 起動
  document.addEventListener('DOMContentLoaded', () => {
    if (window.pdfjsLib) {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc =
        'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    }
    bindEvents();
    initScratchpad();
    renderColorPalette();
    updateBookLoadedUI();
    refreshBookshelf();
    initPwaSupport();
  });
})();

