/* 汎用デジタル教科書・学習支援プラットフォーム v5 (Vanilla JS / ビルド不要版)
 * 主な機能:
 * 1. スキップページ（表紙・目次除外＆ノンブル補正）による論理ページ番号表示・ジャンプ
 * 2. トースト型スライド本棚ドロワー＆フォルダー階層管理
 * 3. ノート新規作成＆いつでも編集（背景色自由変更・テンプレート20種・表紙30種・間隔3〜15mm・表紙タイトル印字）
 * 4. 手書き合成済みPDF／PNG書き出し（純正バイナリPDFジェネレータ内蔵）
 * 5. マイペン・プリセット、全ページサムネイル一覧（並べ替え・複製・削除）、全教材横断検索、学習＆ポモドーロ時計
 * 6. ページ連携「メモSpace」・3重パームガード＆3段階画面ロック・連続縦横スクロール・PWA完全オフライン対応
 */
(() => {
  'use strict';

  // =========================================================================
  // 1. 定数・内蔵サンプルパック（全商情報処理検定1級）
  // =========================================================================
  const DB_NAME = 'DigitalTextbookVanillaDB';
  const DB_VERSION = 2;
  const STORE_PDFS = 'pdfs';
  const STORE_BOOKS = 'books';
  const STORE_USER = 'userData';
  const STORE_FOLDERS = 'folders';
  const MAX_UNDO_STEPS = 60;

  const NOTE_PAPER_SIZES = {
    a4v: { w: 595, h: 842, label: 'A4縦' },
    a4h: { w: 842, h: 595, label: 'A4横' },
    b5v: { w: 516, h: 729, label: 'B5縦' },
  };

  const NOTE_TEMPLATE_LABELS = {
    grid5: '方眼ノート',
    dot5: 'ドット方眼',
    ruled: '横罫線',
    cornell: 'コーネル式',
    blank: '無地',
    flowchart: 'フローチャート設計',
    wireframe: '画面UIワイヤー',
    bitgrid: '2進数・ビット演算',
    tracetable: 'トレース表',
    isometric: 'アイソメトリック方眼',
    journal: '仕訳帳',
    taccount: 'T字勘定(元帳)',
    worksheet: '精算表・試算表',
    costbox: '原価計算ボックス図',
    matrix4: '4分割マトリクス',
    mindmap: 'マインドマップ',
    storyboard: '絵コンテ(16:9)',
    weekly: '週間学習計画表',
    vocab2col: '単語・暗記2列',
    genkou: '原稿用紙(縦書き)',
  };

  const DEFAULT_PEN_PRESETS = [
    { id: 'pr_1', name: '黒細 1.5px', tool: 'pen', color: '#111827', width: 1.5, hlMode: 'straight', shape: 'line' },
    { id: 'pr_2', name: '赤丸 2.5px', tool: 'pen', color: '#ef4444', width: 2.5, hlMode: 'straight', shape: 'line' },
    { id: 'pr_3', name: '青図 2.0px', tool: 'pen', color: '#2563eb', width: 2.0, hlMode: 'straight', shape: 'line' },
    { id: 'pr_4', name: '黄蛍光 20px', tool: 'highlighter', color: '#eab308', width: 20, hlMode: 'straight', shape: 'line' },
  ];

  const COVER_TEMPLATES = [
    { id: 'cov_01', name: 'ロイヤルネイビー', style: 'solid', c1: '#1e3a8a', c2: '#172554', accent: '#60a5fa', dark: true },
    { id: 'cov_02', name: 'クリムゾンレッド', style: 'solid', c1: '#991b1b', c2: '#7f1d1d', accent: '#fca5a5', dark: true },
    { id: 'cov_03', name: 'フォレストグリーン', style: 'solid', c1: '#166534', c2: '#14532d', accent: '#86efac', dark: true },
    { id: 'cov_04', name: 'スレートブラック', style: 'solid', c1: '#1e293b', c2: '#0f172a', accent: '#94a3b8', dark: true },
    { id: 'cov_05', name: 'ロイヤルパープル', style: 'solid', c1: '#581c87', c2: '#3b0764', accent: '#d8b4fe', dark: true },
    { id: 'cov_06', name: 'ティールブルー', style: 'solid', c1: '#115e59', c2: '#134e4a', accent: '#5eead4', dark: true },
    { id: 'cov_07', name: 'マスタードアンバー', style: 'solid', c1: '#b45309', c2: '#78350f', accent: '#fde68a', dark: true },
    { id: 'cov_08', name: 'ローズピンク', style: 'solid', c1: '#9d174d', c2: '#831843', accent: '#f9a8d4', dark: true },
    { id: 'cov_09', name: '紺×ゴールド', style: 'twotone', c1: '#0f172a', c2: '#d97706', accent: '#fef3c7', dark: true },
    { id: 'cov_10', name: '白×コバルト', style: 'twotone', c1: '#f8fafc', c2: '#2563eb', accent: '#1e3a8a', dark: false },
    { id: 'cov_11', name: '炭×エメラルド', style: 'twotone', c1: '#18181b', c2: '#059669', accent: '#d1fae5', dark: true },
    { id: 'cov_12', name: '生成×テラコッタ', style: 'twotone', c1: '#fef3c7', c2: '#c2410c', accent: '#7c2d12', dark: false },
    { id: 'cov_13', name: '黒×ネオンシアン', style: 'twotone', c1: '#090d16', c2: '#06b6d4', accent: '#cffafe', dark: true },
    { id: 'cov_14', name: 'ミント×深緑', style: 'twotone', c1: '#ecfdf5', c2: '#047857', accent: '#064e3b', dark: false },
    { id: 'cov_15', name: 'トラッドストライプ', style: 'stripe', c1: '#1e3a8a', c2: '#3b82f6', accent: '#ffffff', dark: true },
    { id: 'cov_16', name: 'レジメンタル斜線', style: 'diagonal', c1: '#1e293b', c2: '#dc2626', accent: '#f8fafc', dark: true },
    { id: 'cov_17', name: 'ギンガムチェック', style: 'check', c1: '#eff6ff', c2: '#93c5fd', accent: '#1d4ed8', dark: false },
    { id: 'cov_18', name: 'ウィンドウペン方眼', style: 'gridcover', c1: '#f8fafc', c2: '#cbd5e1', accent: '#0f172a', dark: false },
    { id: 'cov_19', name: 'ボーダーバンド', style: 'band', c1: '#fdf8e8', c2: '#0f172a', accent: '#d97706', dark: false },
    { id: 'cov_20', name: 'サンセットグラデ', style: 'grad', c1: '#ea580c', c2: '#be185d', accent: '#fff7ed', dark: true },
    { id: 'cov_21', name: 'オーシャングラデ', style: 'grad', c1: '#0284c7', c2: '#1e3a8a', accent: '#e0f2fe', dark: true },
    { id: 'cov_22', name: 'オーロラグラデ', style: 'grad', c1: '#7c3aed', c2: '#0d9488', accent: '#f3e8ff', dark: true },
    { id: 'cov_23', name: 'ミッドナイトスカイ', style: 'grad', c1: '#0f172a', c2: '#312e81', accent: '#c7d2fe', dark: true },
    { id: 'cov_24', name: 'フォレストミスト', style: 'grad', c1: '#065f46', c2: '#1e293b', accent: '#a7f3d0', dark: true },
    { id: 'cov_25', name: '情報工学サーキット', style: 'circuit', c1: '#0c4a6e', c2: '#0284c7', accent: '#38bdf8', dark: true },
    { id: 'cov_26', name: 'ターミナルコード', style: 'terminal', c1: '#090d16', c2: '#1e293b', accent: '#4ade80', dark: true },
    { id: 'cov_27', name: '会計・簿記元帳', style: 'ledger', c1: '#14532d', c2: '#fefce8', accent: '#eab308', dark: true },
    { id: 'cov_28', name: 'ビジネスレザー風', style: 'leather', c1: '#3f2e26', c2: '#291d18', accent: '#f59e0b', dark: true },
    { id: 'cov_29', name: 'ダーク黒板チョーク', style: 'chalkboard', c1: '#1f2d27', c2: '#14201b', accent: '#fde047', dark: true },
    { id: 'cov_30', name: 'クラフトヴィンテージ', style: 'kraft', c1: '#d6b88d', c2: '#b08d57', accent: '#3e2723', dark: false },
  ];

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
    folders: [],
    currentFolderId: null, // null = 本棚ルート
    newFolderColor: '#2563eb',
    movingBookHash: null,

    activeBook: null,
    pdfDoc: null, // PDF教材の時のみ存在（自作ノート時は null）
    currentPage: 1,
    scale: 1.15,
    scrollDirection: 'vertical', // 'vertical' | 'horizontal'
    basePageWidth: 612,
    basePageHeight: 792,
    pageSlots: new Map(), // pageNum -> { card, pdfCanvas, inkCanvas, width, height, renderedScale, rendering }

    userData: null,
    activeLayerId: 'layer_1',
    activeTab: 'memo',
    drawerOpen: true,
    drawerFloating: false,

    // ノート新規作成／編集状態
    editingNoteHash: null, // null = 新規作成, string = 既存ノート設定変更
    selectedCoverId: 'cov_01',
    selectedNoteBgColor: '#ffffff',

    // ヘッダー常駐タイマー＆ポモドーロ時計状態
    headerTimerMode: 'stopwatch', // 'stopwatch' | 'pomodoro' | 'exam60'
    headerTimerRunning: false,
    headerTimerSeconds: 0,
    headerTimerInterval: null,

    // メモSpace状態
    memoView: 'current', // 'current' | 'index'
    memoPadColor: '#1e293b',
    memoPadDrawing: false,
    memoPadActiveStroke: null,
    memoSaveTimer: null,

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
        if (!db.objectStoreNames.contains(STORE_FOLDERS)) db.createObjectStore(STORE_FOLDERS, { keyPath: 'id' });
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

  async function dbDelete(storeName, key) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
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
      pageMemos: {},
      penPresets: DEFAULT_PEN_PRESETS.map((p) => ({ ...p })),
      customColors: [],
      customFlashcards: [],
      cardProgress: {},
      examHistory: [],
      wrongShuffleIds: [],
      pack: null,
    };
  }

  function normalizeUserData(udata, bookHash) {
    const base = createEmptyUserData(bookHash);
    return {
      ...base,
      ...udata,
      bookHash,
      layers: (udata && Array.isArray(udata.layers) && udata.layers.length > 0) ? udata.layers : base.layers,
      strokes: (udata && udata.strokes) || {},
      pageMemos: (udata && udata.pageMemos) || {},
      penPresets: (udata && Array.isArray(udata.penPresets) && udata.penPresets.length > 0) ? udata.penPresets : base.penPresets,
      customColors: (udata && udata.customColors) || [],
      customFlashcards: (udata && udata.customFlashcards) || [],
      cardProgress: (udata && udata.cardProgress) || {},
      examHistory: (udata && udata.examHistory) || [],
      wrongShuffleIds: (udata && udata.wrongShuffleIds) || [],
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
  // 6. スキップページ（論理ページ番号）エンジン・20種テンプレート・30種表紙・本棚
  // =========================================================================
  function hasActiveDocument() {
    if (!state.activeBook || !state.userData) return false;
    if (state.activeBook.bookType === 'note') return true;
    return Boolean(state.pdfDoc);
  }

  function getTotalPages() {
    if (!state.activeBook) return 0;
    if (state.activeBook.bookType === 'note') {
      return state.activeBook.totalPages || 1;
    }
    return state.pdfDoc ? state.pdfDoc.numPages : 0;
  }

  // スキップページ設定取得（表紙・目次除外＆ノンブル補正）
  function getPageConfig(book = state.activeBook) {
    const raw = (book && book.pageConfig) || {};
    return {
      skipFront: Math.max(0, parseInt(raw.skipFront, 10) || 0),
      skippedPages: Array.isArray(raw.skippedPages) ? raw.skippedPages : [],
    };
  }

  function isPhysicalPageSkipped(physPage, book = state.activeBook) {
    const cfg = getPageConfig(book);
    if (physPage <= cfg.skipFront) return true;
    return cfg.skippedPages.includes(physPage);
  }

  // 物理ページ番号（1〜N）から論理ページ番号・ラベルを算出
  function getLogicalPageInfo(physPage, book = state.activeBook) {
    const totalPhys = book ? (book.bookType === 'note' ? (book.totalPages || 1) : (state.pdfDoc ? state.pdfDoc.numPages : (book.totalPages || 1))) : 1;
    const cfg = getPageConfig(book);
    let totalLogical = 0;
    let logicalNum = null;

    for (let p = 1; p <= totalPhys; p++) {
      const skipped = p <= cfg.skipFront || cfg.skippedPages.includes(p);
      if (!skipped) {
        totalLogical += 1;
        if (p === physPage) logicalNum = totalLogical;
      }
    }

    const isSkipped = logicalNum === null;
    let label = '';
    if (isSkipped) {
      if (book && book.bookType === 'note' && book.noteConfig && book.noteConfig.includeCover && physPage === 1) {
        label = '表紙';
      } else if (physPage <= cfg.skipFront) {
        label = physPage === 1 ? '表紙/前付' : `前付(${physPage})`;
      } else {
        label = `スキップ(${physPage})`;
      }
    } else {
      label = `P.${logicalNum}`;
    }

    return {
      physPage,
      isSkipped,
      logicalNum,
      label,
      totalLogical: Math.max(1, totalLogical),
      totalPhys,
    };
  }

  // 書籍本来のページ番号（論理P）→ 実際の物理ページ番号へ変換
  function logicalToPhysicalPage(logicalTarget, book = state.activeBook) {
    const totalPhys = getTotalPages();
    if (totalPhys <= 0) return 1;
    const target = Math.max(1, parseInt(logicalTarget, 10) || 1);
    const cfg = getPageConfig(book);
    let count = 0;
    let lastValid = 1;
    for (let p = 1; p <= totalPhys; p++) {
      const skipped = p <= cfg.skipFront || cfg.skippedPages.includes(p);
      if (!skipped) {
        count += 1;
        lastValid = p;
        if (count === target) return p;
      }
    }
    return lastValid;
  }

  function scrollToLogicalPage(logicalNum, behavior = 'smooth') {
    const phys = logicalToPhysicalPage(logicalNum);
    scrollToPage(phys, behavior);
  }

  // 色の明度判定（ダーク黒板背景などのときに罫線色を自動反転）
  function isDarkHexColor(hex) {
    const clean = String(hex || '#ffffff').replace('#', '');
    if (clean.length < 6) return false;
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return lum < 0.45;
  }

  // 30種類の表紙デザイン描画エンジン（タイトル自動印字付き）
  function drawNoteCoverToCanvas(ctx, w, h, coverId, title, subtitle = '') {
    const tpl = COVER_TEMPLATES.find((c) => c.id === coverId) || COVER_TEMPLATES[0];
    ctx.save();

    // 1. ベース背景
    if (tpl.style === 'grad' || tpl.style === 'solid' || tpl.style === 'leather' || tpl.style === 'chalkboard' || tpl.style === 'kraft') {
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, tpl.c1);
      grad.addColorStop(1, tpl.c2);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    } else if (tpl.style === 'twotone') {
      ctx.fillStyle = tpl.c1;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = tpl.c2;
      ctx.fillRect(0, h * 0.62, w, h * 0.38);
    } else if (tpl.style === 'stripe') {
      ctx.fillStyle = tpl.c1;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = tpl.c2;
      const sw = w / 12;
      for (let i = 0; i < 12; i += 2) ctx.fillRect(i * sw, 0, sw, h);
    } else if (tpl.style === 'diagonal') {
      ctx.fillStyle = tpl.c1;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = tpl.c2;
      ctx.lineWidth = w * 0.08;
      ctx.beginPath();
      ctx.moveTo(-w * 0.2, h * 0.85);
      ctx.lineTo(w * 1.2, h * 0.15);
      ctx.stroke();
    } else if (tpl.style === 'check') {
      ctx.fillStyle = tpl.c1;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = tpl.c2;
      ctx.globalAlpha = 0.35;
      const cell = w / 8;
      for (let y = 0; y < h; y += cell * 2) ctx.fillRect(0, y, w, cell);
      for (let x = 0; x < w; x += cell * 2) ctx.fillRect(x, 0, cell, h);
      ctx.globalAlpha = 1;
    } else if (tpl.style === 'gridcover') {
      ctx.fillStyle = tpl.c1;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = tpl.c2;
      ctx.lineWidth = Math.max(1, w * 0.004);
      const step = w / 7;
      for (let x = step; x < w; x += step) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
      for (let y = step; y < h; y += step) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    } else if (tpl.style === 'band') {
      ctx.fillStyle = tpl.c1;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = tpl.c2;
      ctx.fillRect(0, h * 0.16, w, h * 0.28);
      ctx.fillStyle = tpl.accent;
      ctx.fillRect(0, h * 0.44, w, h * 0.02);
    } else if (tpl.style === 'circuit') {
      ctx.fillStyle = tpl.c1;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = tpl.accent;
      ctx.globalAlpha = 0.28;
      ctx.lineWidth = Math.max(1, w * 0.006);
      for (let i = 1; i <= 6; i++) {
        const y = (h / 7) * i;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w * (0.3 + (i % 3) * 0.2), y);
        ctx.lineTo(w * (0.4 + (i % 3) * 0.2), y - h * 0.04);
        ctx.lineTo(w, y - h * 0.04);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else if (tpl.style === 'terminal') {
      ctx.fillStyle = tpl.c1;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = tpl.accent;
      ctx.font = `700 ${Math.max(10, Math.round(w * 0.045))}px monospace`;
      ctx.fillText('> ./study_note.sh', w * 0.14, h * 0.14);
    } else if (tpl.style === 'ledger') {
      ctx.fillStyle = tpl.c1;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = tpl.accent;
      ctx.lineWidth = Math.max(1.5, w * 0.008);
      ctx.strokeRect(w * 0.12, h * 0.06, w * 0.82, h * 0.88);
    } else {
      ctx.fillStyle = tpl.c1;
      ctx.fillRect(0, 0, w, h);
    }

    // 2. 左端の製本背表紙クロス帯
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.fillRect(0, 0, w * 0.075, h);
    ctx.fillStyle = tpl.accent;
    ctx.fillRect(w * 0.075, 0, Math.max(1.5, w * 0.008), h);

    // 3. 中央のタイトルラベルプレート（白抜きカード枠）
    const boxX = w * 0.15;
    const boxY = h * 0.22;
    const boxW = w * 0.74;
    const boxH = h * 0.26;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, boxW, boxH, Math.max(6, w * 0.025));
    ctx.fill();

    ctx.strokeStyle = tpl.accent;
    ctx.lineWidth = Math.max(1.5, w * 0.008);
    ctx.stroke();

    // 4. タイトル自動印字（複数行折り返し対応）
    const dispTitle = (title || 'オリジナルノート').trim();
    ctx.fillStyle = '#0f172a';
    const fontSize = Math.max(11, Math.round(w * 0.058));
    ctx.font = `800 ${fontSize}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const maxLineW = boxW * 0.86;
    const lines = [];
    let cur = '';
    for (const ch of dispTitle) {
      if (ctx.measureText(cur + ch).width > maxLineW && cur.length > 0) {
        lines.push(cur);
        cur = ch;
        if (lines.length >= 2) break;
      } else {
        cur += ch;
      }
    }
    if (cur && lines.length < 2) lines.push(cur);

    const lineH = fontSize * 1.3;
    const startY = boxY + boxH * (subtitle ? 0.42 : 0.5) - ((lines.length - 1) * lineH) / 2;
    lines.forEach((ln, idx) => {
      ctx.fillText(ln, boxX + boxW / 2, startY + idx * lineH);
    });

    if (subtitle) {
      ctx.fillStyle = '#64748b';
      ctx.font = `700 ${Math.max(8, Math.round(w * 0.032))}px sans-serif`;
      ctx.fillText(subtitle, boxX + boxW / 2, boxY + boxH * 0.8);
    }

    ctx.restore();
  }

  // 全20種類の用紙テンプレート描画エンジン（背景色＆間隔3〜15mm自由カスタマイズ対応）
  function drawNoteTemplateToCanvas(ctx, w, h, cfg, physPageNum) {
    const template = (cfg && cfg.template) || 'grid5';
    const bgColor = (cfg && cfg.bgColor) || '#ffffff';
    const spacingMm = Math.max(3, Math.min(15, parseFloat(cfg && cfg.spacingMm) || 5));
    const includeCover = Boolean(cfg && cfg.includeCover);

    // 1ページ目を表紙にする設定の場合
    if (includeCover && physPageNum === 1) {
      const sub = `${NOTE_TEMPLATE_LABELS[template] || ''} / ${spacingMm}mm`;
      drawNoteCoverToCanvas(ctx, w, h, (cfg && cfg.coverId) || 'cov_01', (state.activeBook && state.activeBook.title) || 'ノート', sub);
      return;
    }

    const darkBg = isDarkHexColor(bgColor);
    const lineMain = darkBg ? 'rgba(255, 255, 255, 0.16)' : '#cbd5e1';
    const lineSub = darkBg ? 'rgba(255, 255, 255, 0.09)' : '#e2e8f0';
    const lineBlue = darkBg ? 'rgba(147, 197, 253, 0.22)' : '#dbeafe';
    const lineAccent = darkBg ? 'rgba(252, 165, 165, 0.45)' : '#fca5a5';
    const textMuted = darkBg ? 'rgba(255, 255, 255, 0.45)' : '#94a3b8';

    ctx.save();
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, w, h);

    const scaleRatio = w / 595; // A4幅基準
    const step = (spacingMm * 2.8346) * scaleRatio; // 1mm = 2.8346pt

    if (template === 'grid5') {
      ctx.strokeStyle = lineSub;
      ctx.lineWidth = Math.max(0.5, 0.7 * scaleRatio);
      ctx.beginPath();
      for (let x = step; x < w; x += step) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
      for (let y = step; y < h; y += step) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
      ctx.stroke();

      ctx.strokeStyle = lineMain;
      ctx.lineWidth = Math.max(0.8, 1.0 * scaleRatio);
      ctx.beginPath();
      for (let x = step * 5; x < w; x += step * 5) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
      for (let y = step * 5; y < h; y += step * 5) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
      ctx.stroke();
    } else if (template === 'dot5') {
      ctx.fillStyle = darkBg ? 'rgba(255,255,255,0.32)' : '#94a3b8';
      const r = Math.max(0.75, 1.1 * scaleRatio);
      for (let y = step; y < h; y += step) {
        for (let x = step; x < w; x += step) {
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (template === 'ruled') {
      const topMargin = 56 * scaleRatio;
      const lineStep = Math.max(12 * scaleRatio, step * 1.45);
      const leftMargin = 42 * scaleRatio;

      ctx.strokeStyle = lineMain;
      ctx.lineWidth = Math.max(1, 1.4 * scaleRatio);
      ctx.beginPath(); ctx.moveTo(0, topMargin); ctx.lineTo(w, topMargin); ctx.stroke();

      ctx.strokeStyle = lineAccent;
      ctx.lineWidth = Math.max(0.8, 1.0 * scaleRatio);
      ctx.beginPath(); ctx.moveTo(leftMargin, 0); ctx.lineTo(leftMargin, h); ctx.stroke();

      ctx.strokeStyle = lineBlue;
      ctx.lineWidth = Math.max(0.6, 0.9 * scaleRatio);
      ctx.beginPath();
      for (let y = topMargin + lineStep; y < h - 24 * scaleRatio; y += lineStep) {
        ctx.moveTo(0, y); ctx.lineTo(w, y);
      }
      ctx.stroke();
    } else if (template === 'cornell') {
      const headerY = 64 * scaleRatio;
      const cueX = w * 0.28;
      const summaryY = h * 0.82;
      const lineStep = Math.max(12 * scaleRatio, step * 1.4);

      ctx.strokeStyle = lineSub;
      ctx.lineWidth = Math.max(0.5, 0.8 * scaleRatio);
      ctx.beginPath();
      for (let y = headerY + lineStep; y < summaryY - 4; y += lineStep) {
        ctx.moveTo(cueX, y); ctx.lineTo(w, y);
      }
      ctx.stroke();

      ctx.strokeStyle = lineMain;
      ctx.lineWidth = Math.max(1.1, 1.5 * scaleRatio);
      ctx.beginPath();
      ctx.moveTo(0, headerY); ctx.lineTo(w, headerY);
      ctx.moveTo(cueX, headerY); ctx.lineTo(cueX, summaryY);
      ctx.moveTo(0, summaryY); ctx.lineTo(w, summaryY);
      ctx.stroke();

      ctx.fillStyle = textMuted;
      ctx.font = `700 ${Math.max(8, Math.round(9.5 * scaleRatio))}px sans-serif`;
      ctx.fillText('TITLE / DATE', 16 * scaleRatio, 24 * scaleRatio);
      ctx.fillText('KEYWORDS', 12 * scaleRatio, headerY + 18 * scaleRatio);
      ctx.fillText('NOTES', cueX + 12 * scaleRatio, headerY + 18 * scaleRatio);
      ctx.fillText('SUMMARY', 12 * scaleRatio, summaryY + 18 * scaleRatio);
    } else if (template === 'flowchart') {
      // 6. フローチャート設計用紙
      ctx.strokeStyle = lineSub;
      ctx.lineWidth = 0.6 * scaleRatio;
      ctx.beginPath();
      for (let x = step; x < w; x += step) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
      for (let y = step; y < h; y += step) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
      ctx.stroke();

      // 中央主軸ガイド＆開始/終了枠
      ctx.strokeStyle = lineAccent;
      ctx.setLineDash([4 * scaleRatio, 4 * scaleRatio]);
      ctx.beginPath(); ctx.moveTo(w * 0.5, 36 * scaleRatio); ctx.lineTo(w * 0.5, h - 36 * scaleRatio); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = textMuted;
      ctx.font = `700 ${Math.round(9 * scaleRatio)}px sans-serif`;
      ctx.fillText('FLOWCHART DESIGN SHEET', 16 * scaleRatio, 20 * scaleRatio);
    } else if (template === 'wireframe') {
      // 7. 画面UI・ワイヤーフレーム用紙
      const padX = w * 0.12;
      const padY = h * 0.08;
      const scrW = w * 0.76;
      const scrH = h * 0.82;
      ctx.strokeStyle = lineMain;
      ctx.lineWidth = 1.5 * scaleRatio;
      ctx.strokeRect(padX, padY, scrW, scrH);
      ctx.strokeRect(padX, padY, scrW, 28 * scaleRatio);
      ctx.strokeStyle = lineSub;
      ctx.lineWidth = 0.6 * scaleRatio;
      for (let x = padX + step; x < padX + scrW; x += step) { ctx.beginPath(); ctx.moveTo(x, padY + 28 * scaleRatio); ctx.lineTo(x, padY + scrH); ctx.stroke(); }
      for (let y = padY + 28 * scaleRatio + step; y < padY + scrH; y += step) { ctx.beginPath(); ctx.moveTo(padX, y); ctx.lineTo(padX + scrW, y); ctx.stroke(); }
    } else if (template === 'bitgrid') {
      // 8. 2進数・ビット演算マス目用紙（8bit / 16bit）
      const startX = 36 * scaleRatio;
      const cols = 16;
      const cellW = (w - startX * 2) / cols;
      const rowH = Math.max(18 * scaleRatio, step * 1.4);
      ctx.fillStyle = textMuted;
      ctx.font = `700 ${Math.round(8.5 * scaleRatio)}px monospace`;
      const weights = ['32768','16384','8192','4096','2048','1024','512','256','128','64','32','16','8','4','2','1'];
      for (let c = 0; c < cols; c++) {
        ctx.fillText(weights[c], startX + c * cellW + 2 * scaleRatio, 32 * scaleRatio);
      }
      ctx.strokeStyle = lineSub;
      ctx.lineWidth = 0.8 * scaleRatio;
      for (let y = 40 * scaleRatio; y < h - 30 * scaleRatio; y += rowH) {
        ctx.strokeRect(startX, y, w - startX * 2, rowH);
        for (let c = 1; c < cols; c++) {
          ctx.beginPath();
          ctx.moveTo(startX + c * cellW, y);
          ctx.lineTo(startX + c * cellW, y + rowH);
          ctx.stroke();
        }
      }
      // 4ビット(ニブル)＆8ビット区切り強調線
      ctx.strokeStyle = lineAccent;
      ctx.lineWidth = 1.4 * scaleRatio;
      [4, 8, 12].forEach((c) => {
        ctx.beginPath();
        ctx.moveTo(startX + c * cellW, 24 * scaleRatio);
        ctx.lineTo(startX + c * cellW, h - 30 * scaleRatio);
        ctx.stroke();
      });
    } else if (template === 'tracetable') {
      // 9. アルゴリズム・トレース表用紙
      const leftX = 24 * scaleRatio;
      const topY = 32 * scaleRatio;
      const tableW = w - leftX * 2;
      const cols = 8;
      const colW = tableW / cols;
      const rowH = Math.max(18 * scaleRatio, step * 1.45);
      ctx.strokeStyle = lineMain;
      ctx.lineWidth = 1.2 * scaleRatio;
      ctx.strokeRect(leftX, topY, tableW, rowH * 1.3);
      ctx.fillStyle = textMuted;
      ctx.font = `700 ${Math.round(9 * scaleRatio)}px sans-serif`;
      ctx.fillText('STEP / 変数名', leftX + 6 * scaleRatio, topY + rowH * 0.8);
      for (let c = 1; c < cols; c++) {
        ctx.beginPath(); ctx.moveTo(leftX + c * colW, topY); ctx.lineTo(leftX + c * colW, h - 28 * scaleRatio); ctx.stroke();
      }
      ctx.strokeStyle = lineSub;
      for (let y = topY + rowH * 1.3; y < h - 28 * scaleRatio; y += rowH) {
        ctx.strokeRect(leftX, y, tableW, rowH);
      }
    } else if (template === 'isometric') {
      // 10. アイソメトリック（30度斜め方眼）
      ctx.strokeStyle = lineSub;
      ctx.lineWidth = 0.7 * scaleRatio;
      const tan30 = Math.tan(Math.PI / 6);
      const dy = step * 1.4;
      for (let y = -h; y < h * 2; y += dy) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y + w * tan30); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y - w * tan30); ctx.stroke();
      }
      for (let x = step; x < w; x += step * 1.2) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
      }
    } else if (template === 'journal') {
      // 11. 仕訳帳テンプレート
      const lx = 22 * scaleRatio;
      const tw = w - lx * 2;
      const ty = 44 * scaleRatio;
      const rowH = Math.max(20 * scaleRatio, step * 1.5);
      const cols = [0, 0.11, 0.56, 0.64, 0.82, 1.0];
      const headers = ['日付', '摘要（借方科目 / 貸方科目）', '元丁', '借方金額', '貸方金額'];
      ctx.strokeStyle = lineMain;
      ctx.lineWidth = 1.3 * scaleRatio;
      ctx.strokeRect(lx, ty, tw, rowH);
      ctx.fillStyle = textMuted;
      ctx.font = `700 ${Math.round(9 * scaleRatio)}px sans-serif`;
      for (let i = 0; i < headers.length; i++) {
        ctx.fillText(headers[i], lx + tw * cols[i] + 5 * scaleRatio, ty + rowH * 0.68);
        if (i > 0) {
          ctx.beginPath(); ctx.moveTo(lx + tw * cols[i], ty); ctx.lineTo(lx + tw * cols[i], h - 26 * scaleRatio); ctx.stroke();
        }
      }
      ctx.strokeStyle = lineBlue;
      ctx.lineWidth = 0.8 * scaleRatio;
      for (let y = ty + rowH; y < h - 26 * scaleRatio; y += rowH) {
        ctx.strokeRect(lx, y, tw, rowH);
      }
    } else if (template === 'taccount') {
      // 12. T字勘定（総勘定元帳 6ボックス）
      const pad = 28 * scaleRatio;
      const colW = (w - pad * 3) / 2;
      const boxH = (h - pad * 4) / 3;
      ctx.strokeStyle = lineMain;
      ctx.lineWidth = 1.4 * scaleRatio;
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 2; c++) {
          const bx = pad + c * (colW + pad);
          const by = pad + r * (boxH + pad);
          const headY = by + 24 * scaleRatio;
          ctx.beginPath();
          ctx.moveTo(bx, headY); ctx.lineTo(bx + colW, headY);
          ctx.moveTo(bx + colW / 2, headY); ctx.lineTo(bx + colW / 2, by + boxH);
          ctx.stroke();
          ctx.strokeStyle = lineSub;
          ctx.strokeRect(bx + 12 * scaleRatio, by + 3 * scaleRatio, colW - 24 * scaleRatio, 18 * scaleRatio);
          ctx.strokeStyle = lineMain;
        }
      }
    } else if (template === 'worksheet') {
      // 13. 精算表・試算表ワークシート
      const lx = 20 * scaleRatio;
      const tw = w - lx * 2;
      const ty = 40 * scaleRatio;
      const rowH = Math.max(18 * scaleRatio, step * 1.4);
      const cols = [0, 0.28, 0.46, 0.64, 0.82, 1.0];
      const names = ['勘定科目', '試算表(借/貸)', '整理記入', '損益計算書', '貸借対照表'];
      ctx.strokeStyle = lineMain;
      ctx.lineWidth = 1.2 * scaleRatio;
      ctx.strokeRect(lx, ty, tw, rowH);
      ctx.fillStyle = textMuted;
      ctx.font = `700 ${Math.round(8.5 * scaleRatio)}px sans-serif`;
      for (let i = 0; i < names.length; i++) {
        ctx.fillText(names[i], lx + tw * cols[i] + 4 * scaleRatio, ty + rowH * 0.68);
        if (i > 0) {
          ctx.beginPath(); ctx.moveTo(lx + tw * cols[i], ty); ctx.lineTo(lx + tw * cols[i], h - 24 * scaleRatio); ctx.stroke();
        }
      }
      ctx.strokeStyle = lineSub;
      for (let y = ty + rowH; y < h - 24 * scaleRatio; y += rowH) {
        ctx.strokeRect(lx, y, tw, rowH);
      }
    } else if (template === 'costbox') {
      // 14. 原価計算ボックス図用紙（材料費・加工費）
      ctx.strokeStyle = lineSub;
      ctx.lineWidth = 0.6 * scaleRatio;
      for (let x = step; x < w; x += step) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
      for (let y = step; y < h; y += step) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }

      const drawBox = (bx, by, bw, bh, label) => {
        ctx.strokeStyle = lineMain;
        ctx.lineWidth = 1.5 * scaleRatio;
        ctx.strokeRect(bx, by, bw, bh);
        ctx.beginPath();
        ctx.moveTo(bx + bw / 2, by); ctx.lineTo(bx + bw / 2, by + bh);
        ctx.moveTo(bx, by + bh * 0.35); ctx.lineTo(bx + bw / 2, by + bh * 0.35);
        ctx.moveTo(bx + bw / 2, by + bh * 0.65); ctx.lineTo(bx + bw, by + bh * 0.65);
        ctx.stroke();
        ctx.fillStyle = textMuted;
        ctx.font = `700 ${Math.round(10 * scaleRatio)}px sans-serif`;
        ctx.fillText(label, bx, by - 6 * scaleRatio);
      };
      drawBox(w * 0.1, h * 0.12, w * 0.8, h * 0.34, '【直接材料費ボックス】月初 ＋ 当月投入 ＝ 完成品 ＋ 月末仕掛品');
      drawBox(w * 0.1, h * 0.56, w * 0.8, h * 0.34, '【加工費ボックス（換算量）】月初 ＋ 当月投入 ＝ 完成品 ＋ 月末仕掛品');
    } else if (template === 'matrix4') {
      // 15. 4分割マトリクス（SWOT・比較整理）
      const pad = 28 * scaleRatio;
      ctx.strokeStyle = lineMain;
      ctx.lineWidth = 1.6 * scaleRatio;
      ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);
      ctx.beginPath();
      ctx.moveTo(w / 2, pad); ctx.lineTo(w / 2, h - pad);
      ctx.moveTo(pad, h / 2); ctx.lineTo(w - pad, h / 2);
      ctx.stroke();
    } else if (template === 'mindmap') {
      // 16. マインドマップ用紙
      const cx = w / 2;
      const cy = h / 2;
      ctx.strokeStyle = lineSub;
      ctx.lineWidth = 0.8 * scaleRatio;
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(ang) * w * 0.45, cy + Math.sin(ang) * h * 0.45); ctx.stroke();
      }
      ctx.strokeStyle = lineMain;
      ctx.lineWidth = 1.6 * scaleRatio;
      ctx.beginPath(); ctx.ellipse(cx, cy, 72 * scaleRatio, 44 * scaleRatio, 0, 0, Math.PI * 2); ctx.stroke();
    } else if (template === 'storyboard') {
      // 17. 絵コンテ・動画構成用紙（16:9枠＋セリフ）
      const pad = 26 * scaleRatio;
      const rowH = (h - pad * 5) / 4;
      const frameW = rowH * (16 / 9);
      ctx.strokeStyle = lineMain;
      ctx.lineWidth = 1.1 * scaleRatio;
      for (let i = 0; i < 4; i++) {
        const y = pad + i * (rowH + pad);
        ctx.strokeRect(pad, y, frameW, rowH);
        ctx.strokeRect(pad + frameW + 10 * scaleRatio, y, w - pad * 2 - frameW - 10 * scaleRatio, rowH);
      }
    } else if (template === 'weekly') {
      // 18. 週間学習計画表
      const pad = 22 * scaleRatio;
      const tw = w - pad * 2;
      const th = h - pad * 2;
      const days = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
      const cw = tw / 7;
      ctx.strokeStyle = lineMain;
      ctx.lineWidth = 1.1 * scaleRatio;
      ctx.strokeRect(pad, pad, tw, th);
      ctx.fillStyle = textMuted;
      ctx.font = `700 ${Math.round(9 * scaleRatio)}px sans-serif`;
      for (let i = 0; i < 7; i++) {
        const x = pad + i * cw;
        ctx.fillText(days[i], x + 8 * scaleRatio, pad + 16 * scaleRatio);
        if (i > 0) { ctx.beginPath(); ctx.moveTo(x, pad); ctx.lineTo(x, pad + th); ctx.stroke(); }
      }
      ctx.beginPath(); ctx.moveTo(pad, pad + 24 * scaleRatio); ctx.lineTo(pad + tw, pad + 24 * scaleRatio); ctx.stroke();
      ctx.strokeStyle = lineSub;
      for (let y = pad + 24 * scaleRatio + step * 1.5; y < pad + th; y += step * 1.5) {
        ctx.beginPath(); ctx.moveTo(pad, y); ctx.lineTo(pad + tw, y); ctx.stroke();
      }
    } else if (template === 'vocab2col') {
      // 19. 単語・暗記2列リスト用紙
      const pad = 26 * scaleRatio;
      const splitX = w * 0.38;
      const lineStep = Math.max(16 * scaleRatio, step * 1.6);
      ctx.strokeStyle = lineAccent;
      ctx.lineWidth = 1.3 * scaleRatio;
      ctx.beginPath(); ctx.moveTo(splitX, pad); ctx.lineTo(splitX, h - pad); ctx.stroke();
      ctx.strokeStyle = lineBlue;
      ctx.lineWidth = 0.8 * scaleRatio;
      for (let y = pad + lineStep; y < h - pad; y += lineStep) {
        ctx.beginPath(); ctx.moveTo(pad, y); ctx.lineTo(w - pad, y); ctx.stroke();
      }
    } else if (template === 'genkou') {
      // 20. 原稿用紙（縦書きマス目）
      const pad = 28 * scaleRatio;
      const cell = Math.max(14 * scaleRatio, step * 1.3);
      const cols = Math.floor((w - pad * 2) / (cell * 1.35));
      const rows = Math.floor((h - pad * 2) / cell);
      const startX = (w - cols * cell * 1.35) / 2;
      const startY = (h - rows * cell) / 2;
      ctx.strokeStyle = lineAccent;
      ctx.lineWidth = 0.75 * scaleRatio;
      for (let c = 0; c < cols; c++) {
        const cx = startX + c * cell * 1.35;
        ctx.strokeRect(cx, startY, cell, rows * cell);
        for (let r = 1; r < rows; r++) {
          ctx.beginPath(); ctx.moveTo(cx, startY + r * cell); ctx.lineTo(cx + cell, startY + r * cell); ctx.stroke();
        }
      }
    }

    // 論理ページ番号フッター（スキップ時は物理番号を控えめ表示）
    const pInfo = getLogicalPageInfo(physPageNum);
    ctx.fillStyle = textMuted;
    ctx.font = `600 ${Math.max(8, Math.round(9 * scaleRatio))}px monospace`;
    ctx.textAlign = 'center';
    ctx.fillText(`- ${pInfo.isSkipped ? pInfo.label : pInfo.logicalNum} -`, w / 2, h - 10 * scaleRatio);
    ctx.restore();
  }

  function createNoteCoverThumbnail(cfg, title) {
    const dim = NOTE_PAPER_SIZES[(cfg && cfg.paperSize) || 'a4v'] || NOTE_PAPER_SIZES.a4v;
    const c = document.createElement('canvas');
    c.width = Math.floor(dim.w * 0.32);
    c.height = Math.floor(dim.h * 0.32);
    const sub = NOTE_TEMPLATE_LABELS[(cfg && cfg.template) || 'grid5'] || '';
    drawNoteCoverToCanvas(c.getContext('2d'), c.width, c.height, (cfg && cfg.coverId) || 'cov_01', title || 'ノート', sub);
    return c.toDataURL('image/jpeg', 0.82);
  }

  // 表紙テンプレート30種類ギャラリー描画
  function renderCoverTemplateGallery() {
    const grid = $('coverTemplateGrid');
    if (!grid) return;
    grid.innerHTML = '';
    const previewTitle = ($('inputNoteTitle') && $('inputNoteTitle').value.trim()) || 'ノート';
    for (const tpl of COVER_TEMPLATES) {
      const c = document.createElement('canvas');
      c.width = 96;
      c.height = 128;
      drawNoteCoverToCanvas(c.getContext('2d'), 96, 128, tpl.id, previewTitle);
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `cover-tpl-card${state.selectedCoverId === tpl.id ? ' active' : ''}`;
      card.innerHTML = `<img src="${c.toDataURL('image/jpeg', 0.8)}" alt="${escapeHtml(tpl.name)}" /><span class="cover-tpl-name">${escapeHtml(tpl.name)}</span>`;
      card.addEventListener('click', () => {
        state.selectedCoverId = tpl.id;
        renderCoverTemplateGallery();
      });
      grid.appendChild(card);
    }
  }

  // フォルダーのパンくず経路を算出
  function getFolderPath(folderId) {
    const path = [];
    let cur = folderId;
    const guard = new Set();
    while (cur && !guard.has(cur)) {
      guard.add(cur);
      const found = state.folders.find((f) => f.id === cur);
      if (!found) break;
      path.unshift(found);
      cur = found.parentId || null;
    }
    return path;
  }

  function countBooksInFolderTree(folderId) {
    const childIds = new Set([folderId]);
    let added = true;
    while (added) {
      added = false;
      for (const f of state.folders) {
        if (f.parentId && childIds.has(f.parentId) && !childIds.has(f.id)) {
          childIds.add(f.id);
          added = true;
        }
      }
    }
    return state.books.filter((b) => b.folderId && childIds.has(b.folderId)).length;
  }

  async function refreshBookshelf() {
    const [booksList, foldersList] = await Promise.all([
      dbGetAll(STORE_BOOKS),
      dbGetAll(STORE_FOLDERS),
    ]);
    booksList.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
    foldersList.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ja'));
    state.books = booksList;
    state.folders = foldersList;

    if (state.currentFolderId && !state.folders.some((f) => f.id === state.currentFolderId)) {
      state.currentFolderId = null;
    }

    // 1. パンくずリスト
    const bc = $('shelfBreadcrumbs');
    bc.innerHTML = '';
    const rootBtn = document.createElement('button');
    rootBtn.type = 'button';
    rootBtn.className = `crumb-btn${state.currentFolderId === null ? ' current' : ''}`;
    rootBtn.textContent = '🏠 すべて（ルート）';
    rootBtn.addEventListener('click', () => {
      state.currentFolderId = null;
      refreshBookshelf();
    });
    bc.appendChild(rootBtn);

    const path = getFolderPath(state.currentFolderId);
    for (const f of path) {
      const sep = document.createElement('span');
      sep.className = 'crumb-sep';
      sep.textContent = '›';
      bc.appendChild(sep);

      const fBtn = document.createElement('button');
      fBtn.type = 'button';
      fBtn.className = `crumb-btn${f.id === state.currentFolderId ? ' current' : ''}`;
      fBtn.textContent = `📁 ${f.name}`;
      fBtn.addEventListener('click', () => {
        state.currentFolderId = f.id;
        refreshBookshelf();
      });
      bc.appendChild(fBtn);
    }

    // 2. サブフォルダー一覧
    const subFolders = state.folders.filter((f) => (f.parentId || null) === state.currentFolderId);
    $('folderCount').textContent = String(subFolders.length);
    $('folderSection').classList.toggle('hidden', subFolders.length === 0);
    const fGrid = $('folderGrid');
    fGrid.innerHTML = '';

    for (const folder of subFolders) {
      const cnt = countBooksInFolderTree(folder.id);
      const card = document.createElement('div');
      card.className = 'folder-card';
      card.style.borderLeftColor = folder.color || '#2563eb';
      card.innerHTML = `
        <div class="folder-card-main">
          <div class="folder-card-name">📁 ${escapeHtml(folder.name)}</div>
          <div class="folder-card-meta">${cnt}冊の教材・ノート</div>
        </div>
        <div class="folder-card-actions">
          <button class="layer-icon-btn btn-ren-folder" type="button" title="名前変更">✏️</button>
          <button class="layer-icon-btn btn-del-folder" type="button" title="フォルダー削除">🗑</button>
        </div>
      `;
      card.addEventListener('click', () => {
        state.currentFolderId = folder.id;
        refreshBookshelf();
      });
      card.querySelector('.btn-ren-folder').addEventListener('click', async (e) => {
        e.stopPropagation();
        const nextName = prompt('新しいフォルダー名を入力してください', folder.name);
        if (!nextName || !nextName.trim()) return;
        folder.name = nextName.trim();
        await dbPut(STORE_FOLDERS, folder);
        await refreshBookshelf();
      });
      card.querySelector('.btn-del-folder').addEventListener('click', async (e) => {
        e.stopPropagation();
        if (!confirm(`フォルダー「${folder.name}」を削除しますか？\n（※中の教材・ノートは削除されず1つ上の階層へ移動します）`)) return;
        const fallbackParent = folder.parentId || null;
        for (const b of state.books) {
          if (b.folderId === folder.id) {
            b.folderId = fallbackParent;
            await dbPut(STORE_BOOKS, b);
          }
        }
        for (const sf of state.folders) {
          if (sf.parentId === folder.id) {
            sf.parentId = fallbackParent;
            await dbPut(STORE_FOLDERS, sf);
          }
        }
        await dbDelete(STORE_FOLDERS, folder.id);
        await refreshBookshelf();
        showToast('フォルダーを削除しました（中の教材は退避済み）');
      });
      fGrid.appendChild(card);
    }

    // 3. 教材・ノート一覧
    const visibleBooks = state.books.filter((b) => (b.folderId || null) === state.currentFolderId);
    $('shelfCount').textContent = String(visibleBooks.length);
    const grid = $('shelfGrid');
    grid.innerHTML = '';

    if (visibleBooks.length === 0) {
      grid.innerHTML = '<div class="muted-box" style="grid-column:1/-1;">このフォルダーには教材・ノートがありません。<br />上のボタンからPDFを読み込むか、新しいノートを作成してください。</div>';
      return;
    }

    for (const book of visibleBooks) {
      const isNote = book.bookType === 'note';
      const progress = book.totalPages ? Math.round((book.lastPage / book.totalPages) * 100) : 0;
      const isActive = state.activeBook && state.activeBook.bookHash === book.bookHash;
      const tplBadge = isNote && book.noteConfig
        ? `<span class="muted-text">${escapeHtml(NOTE_TEMPLATE_LABELS[book.noteConfig.template] || 'ノート')}</span>`
        : '';

      const card = document.createElement('div');
      card.className = `book-card${isActive ? ' active' : ''}`;
      card.innerHTML = `
        <div class="book-thumb">
          ${book.coverThumbnail ? `<img src="${book.coverThumbnail}" alt="cover" />` : (isNote ? '📓' : '📄')}
        </div>
        <div class="book-info">
          <div>
            <div class="book-badges">
              <span class="book-type-badge ${isNote ? 'note' : 'pdf'}">${isNote ? 'ノート' : 'PDF'}</span>
              ${tplBadge}
            </div>
            <div class="book-title-row">
              <div class="book-name">${escapeHtml(book.title)}</div>
            </div>
            <div class="muted-text" style="margin-top:2px;">${book.lastPage} / ${book.totalPages}枚 (${progress}%)</div>
          </div>
          <div>
            <div class="progress-track"><div class="progress-fill" style="width:${progress}%"></div></div>
            <div class="book-action-row">
              <span class="muted-text" style="margin-right:auto;">⏱ ${Math.floor((book.studySeconds || 0) / 60)}分</span>
              <button class="layer-icon-btn btn-move-book" type="button" title="フォルダーへ移動">📁</button>
              <button class="layer-icon-btn btn-edit-book" type="button" title="${isNote ? '名称・表紙・用紙設定を変更' : 'タイトル変更'}">✏️</button>
              <button class="layer-icon-btn btn-del-book" type="button" title="削除">🗑</button>
            </div>
          </div>
        </div>
      `;
      card.addEventListener('click', () => openBookFromShelf(book));
      card.querySelector('.btn-move-book').addEventListener('click', (e) => {
        e.stopPropagation();
        openMoveBookModal(book);
      });
      card.querySelector('.btn-edit-book').addEventListener('click', async (e) => {
        e.stopPropagation();
        if (isNote) {
          openNoteEditorPanel(book);
          return;
        }
        const nextTitle = prompt('新しいタイトルを入力してください', book.title);
        if (!nextTitle || !nextTitle.trim()) return;
        book.title = nextTitle.trim();
        book.updatedAt = new Date().toISOString();
        await dbPut(STORE_BOOKS, book);
        if (state.activeBook && state.activeBook.bookHash === book.bookHash) {
          state.activeBook.title = book.title;
          $('headerBookTitle').textContent = book.title;
        }
        await refreshBookshelf();
      });
      card.querySelector('.btn-del-book').addEventListener('click', async (e) => {
        e.stopPropagation();
        if (!confirm(`「${book.title}」と手書き・メモデータを端末から削除しますか？`)) return;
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

  function openMoveBookModal(book) {
    state.movingBookHash = book.bookHash;
    $('moveBookTargetTitle').textContent = `「${book.title}」の移動先を選択してください`;
    const sel = $('selectMoveDestination');
    const options = [{ id: '', label: '🏠 すべて（ルート階層）' }];

    const buildOpts = (parentId, prefix) => {
      const children = state.folders.filter((f) => (f.parentId || null) === parentId);
      for (const ch of children) {
        options.push({ id: ch.id, label: `${prefix}📁 ${ch.name}` });
        buildOpts(ch.id, `${prefix}　`);
      }
    };
    buildOpts(null, '');

    sel.innerHTML = options
      .map((o) => `<option value="${escapeHtml(o.id)}">${escapeHtml(o.label)}</option>`)
      .join('');
    sel.value = book.folderId || '';
    $('moveBookModal').classList.remove('hidden');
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
        meta = { ...existing, bookType: 'pdf', updatedAt: new Date().toISOString() };
      } else {
        const thumb = await createCoverThumbnail(doc);
        meta = {
          bookHash: hash,
          bookType: 'pdf',
          folderId: state.currentFolderId || null,
          fileName: fileName || 'document.pdf',
          title: (fileName || '教材PDF').replace(/\.pdf$/i, ''),
          totalPages: doc.numPages,
          lastPage: 1,
          pageConfig: { skipFront: 0, skippedPages: [] },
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
    } else {
      udata = normalizeUserData(udata, hash);
    }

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

    requestAnimationFrame(() => {
      scrollToPage(state.currentPage, 'auto');
      updateVisiblePagesAndRender();
    });
    await refreshBookshelf();
  }

  // 新規作成モード／既存ノート編集モードでパネルを開く
  function openNoteEditorPanel(existingBook = null) {
    $('createFolderPanel').classList.add('hidden');
    $('createNotePanel').classList.remove('hidden');

    if (existingBook) {
      state.editingNoteHash = existingBook.bookHash;
      const cfg = existingBook.noteConfig || {};
      $('notePanelHeading').textContent = `⚙️ ノート設定を変更：「${existingBook.title}」`;
      $('btnSubmitNoteForm').textContent = '✓ 変更を保存して反映';
      $('notePagesFieldWrap').classList.add('hidden');
      $('inputNoteTitle').value = existingBook.title || '';
      $('selectNoteTemplate').value = cfg.template || 'grid5';
      $('selectNoteSize').value = cfg.paperSize || 'a4v';
      const sp = cfg.spacingMm || 5;
      $('inputNoteSpacingNum').value = String(sp);
      $('inputNoteSpacingRange').value = String(sp);
      state.selectedNoteBgColor = cfg.bgColor || '#ffffff';
      $('inputNoteBgColor').value = state.selectedNoteBgColor;
      state.selectedCoverId = cfg.coverId || 'cov_01';
      $('chkNoteIncludeCover').checked = Boolean(cfg.includeCover);
    } else {
      state.editingNoteHash = null;
      $('notePanelHeading').textContent = '📓 新しいノートを作成（テンプレート20種・表紙30種）';
      $('btnSubmitNoteForm').textContent = '📓 ノートを作成して開く';
      $('notePagesFieldWrap').classList.remove('hidden');
      $('inputNoteTitle').value = '';
      $('selectNoteTemplate').value = 'grid5';
      $('selectNoteSize').value = 'a4v';
      $('inputNotePages').value = '5';
      $('inputNoteSpacingNum').value = '5';
      $('inputNoteSpacingRange').value = '5';
      state.selectedNoteBgColor = '#ffffff';
      $('inputNoteBgColor').value = '#ffffff';
      state.selectedCoverId = 'cov_01';
      $('chkNoteIncludeCover').checked = true;
    }

    document.querySelectorAll('.bgcolor-dot').forEach((b) => {
      b.classList.toggle('active', b.dataset.bgcolor.toLowerCase() === state.selectedNoteBgColor.toLowerCase());
    });
    renderCoverTemplateGallery();
    $('inputNoteTitle').focus();
  }

  async function createOrUpdateNoteFromForm() {
    const title = $('inputNoteTitle').value.trim() || '無題のノート';
    const template = $('selectNoteTemplate').value;
    const paperSize = $('selectNoteSize').value;
    const dim = NOTE_PAPER_SIZES[paperSize] || NOTE_PAPER_SIZES.a4v;
    const spacingMm = Math.max(3, Math.min(15, parseFloat($('inputNoteSpacingNum').value) || 5));
    const bgColor = state.selectedNoteBgColor || '#ffffff';
    const coverId = state.selectedCoverId || 'cov_01';
    const includeCover = $('chkNoteIncludeCover').checked;

    const noteConfig = {
      template,
      paperSize,
      width: dim.w,
      height: dim.h,
      spacingMm,
      bgColor,
      coverId,
      includeCover,
    };
    const thumb = createNoteCoverThumbnail(noteConfig, title);

    if (state.editingNoteHash) {
      const target = state.books.find((b) => b.bookHash === state.editingNoteHash);
      if (target) {
        target.title = title;
        target.noteConfig = noteConfig;
        target.coverThumbnail = thumb;
        if (includeCover) {
          const pCfg = getPageConfig(target);
          if (pCfg.skipFront < 1) target.pageConfig = { ...pCfg, skipFront: 1 };
        }
        target.updatedAt = new Date().toISOString();
        await dbPut(STORE_BOOKS, target);
        state.editingNoteHash = null;
        $('createNotePanel').classList.add('hidden');
        await refreshBookshelf();
        if (state.activeBook && state.activeBook.bookHash === target.bookHash) {
          await openNoteBook(target);
        }
        showToast(`✓ ノート「${title}」の設定を更新しました`);
      }
      return;
    }

    const count = Math.max(1, Math.min(50, parseInt($('inputNotePages').value, 10) || 5));
    const hash = `note_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const meta = {
      bookHash: hash,
      bookType: 'note',
      folderId: state.currentFolderId || null,
      fileName: `${title}.note`,
      title,
      totalPages: count,
      lastPage: 1,
      pageConfig: { skipFront: includeCover ? 1 : 0, skippedPages: [] },
      coverThumbnail: thumb,
      noteConfig,
      updatedAt: new Date().toISOString(),
      studySeconds: 0,
    };

    const udata = createEmptyUserData(hash);
    await dbPut(STORE_BOOKS, meta);
    await dbPut(STORE_USER, udata);
    $('createNotePanel').classList.add('hidden');
    await openNoteBook(meta);
    showToast(`📓 ノート「${meta.title}」を作成しました`);
  }

  async function openNoteBook(book) {
    const cfg = book.noteConfig || {
      template: 'grid5',
      paperSize: 'a4v',
      width: 595,
      height: 842,
      spacingMm: 5,
      bgColor: '#ffffff',
      coverId: 'cov_01',
      includeCover: false,
    };
    let udata = await dbGet(STORE_USER, book.bookHash);
    udata = udata ? normalizeUserData(udata, book.bookHash) : createEmptyUserData(book.bookHash);

    state.pdfDoc = null;
    state.activeBook = { ...book, bookType: 'note', noteConfig: cfg };
    state.userData = udata;
    state.basePageWidth = cfg.width || 595;
    state.basePageHeight = cfg.height || 842;
    state.currentPage = Math.min(book.totalPages || 1, Math.max(1, book.lastPage || 1));
    state.activeLayerId = (udata.layers && udata.layers[0]) ? udata.layers[0].id : 'layer_1';
    state.selectedPage = null;
    state.selectedStrokeIds = [];
    state.revealedMemoryIds.clear();

    $('bookshelfModal').classList.add('hidden');
    buildContinuousPageSlots();
    updateBookLoadedUI();
    updatePageNavIndicators();

    requestAnimationFrame(() => {
      scrollToPage(state.currentPage, 'auto');
      updateVisiblePagesAndRender();
    });
    await refreshBookshelf();
  }

  async function insertPageIntoActiveNote() {
    if (!state.activeBook || state.activeBook.bookType !== 'note' || !state.userData) return;
    flushMemoTextSave();
    const insertAfter = state.currentPage;
    const oldTotal = state.activeBook.totalPages || 1;
    const newTotal = oldTotal + 1;

    for (let p = oldTotal; p > insertAfter; p--) {
      const fromKey = pageKeyOf(p);
      const toKey = pageKeyOf(p + 1);
      if (state.userData.strokes[fromKey]) {
        state.userData.strokes[toKey] = state.userData.strokes[fromKey];
        delete state.userData.strokes[fromKey];
      }
      if (state.userData.pageMemos[fromKey]) {
        state.userData.pageMemos[toKey] = state.userData.pageMemos[fromKey];
        delete state.userData.pageMemos[fromKey];
      }
    }
    state.undoStacks = {};
    state.redoStacks = {};

    state.activeBook.totalPages = newTotal;
    state.activeBook.lastPage = insertAfter + 1;
    state.activeBook.updatedAt = new Date().toISOString();
    await dbPut(STORE_BOOKS, state.activeBook);
    await persistUserData();

    buildContinuousPageSlots();
    state.currentPage = insertAfter + 1;
    updatePageNavIndicators();
    syncMemoSpaceToCurrentPage();
    requestAnimationFrame(() => {
      scrollToPage(insertAfter + 1, 'smooth');
      updateVisiblePagesAndRender();
    });
    showToast(`＋ 新しいページを追加しました（全${newTotal}枚）`);
  }

  async function openBookFromShelf(book) {
    if (book.bookType === 'note') {
      await openNoteBook(book);
      return;
    }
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

  function buildContinuousPageSlots() {
    const flow = $('pagesFlow');
    flow.innerHTML = '';
    state.pageSlots.clear();
    const total = getTotalPages();
    if (!hasActiveDocument() || total <= 0) return;

    const estW = Math.floor(state.basePageWidth * state.scale);
    const estH = Math.floor(state.basePageHeight * state.scale);

    const frag = document.createDocumentFragment();
    for (let p = 1; p <= total; p++) {
      const card = document.createElement('div');
      card.className = 'page-card';
      card.dataset.page = String(p);
      card.style.width = `${estW}px`;
      card.style.height = `${estH}px`;

      const pInfo = getLogicalPageInfo(p);
      const badge = document.createElement('div');
      badge.className = `page-badge${pInfo.isSkipped ? ' skipped' : ''}`;
      badge.textContent = pInfo.label;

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
        badge,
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

  function refreshAllPageBadges() {
    for (const [p, slot] of state.pageSlots.entries()) {
      const pInfo = getLogicalPageInfo(p);
      if (slot.badge) {
        slot.badge.textContent = pInfo.label;
        slot.badge.classList.toggle('skipped', pInfo.isSkipped);
      }
      if (state.activeBook && state.activeBook.bookType === 'note') {
        slot.renderedScale = null;
      }
    }
    updatePageNavIndicators();
    syncMemoSpaceToCurrentPage();
    updateVisiblePagesAndRender();
  }

  function applyScaleToAllSlots(nextScale) {
    if (!hasActiveDocument()) return;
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

  async function ensurePageRendered(pageNum) {
    if (!hasActiveDocument()) return;
    const slot = state.pageSlots.get(pageNum);
    if (!slot || slot.rendering || slot.renderedScale === state.scale) return;

    slot.rendering = true;
    const targetScale = state.scale;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    try {
      if (state.activeBook.bookType === 'note') {
        const cfg = state.activeBook.noteConfig || { template: 'grid5', width: 595, height: 842 };
        const cssW = Math.floor((cfg.width || 595) * targetScale);
        const cssH = Math.floor((cfg.height || 842) * targetScale);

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
        drawNoteTemplateToCanvas(ctx, cssW, cssH, cfg, pageNum);

        slot.renderedScale = targetScale;
        redrawInkForPage(pageNum);
      } else if (state.pdfDoc) {
        const page = await state.pdfDoc.getPage(pageNum);
        const vp = page.getViewport({ scale: targetScale });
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
      }
    } catch (e) {
      console.error(`P.${pageNum} レンダリングエラー:`, e);
    } finally {
      slot.rendering = false;
    }
  }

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
    const total = getTotalPages();
    if (!hasActiveDocument() || state.pageSlots.size === 0 || total <= 0) return;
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
      flushMemoTextSave();
      state.currentPage = closestPage;
      updatePageNavIndicators();
      syncMemoSpaceToCurrentPage();
      if (state.activeBook) {
        state.activeBook.lastPage = closestPage;
        state.activeBook.updatedAt = new Date().toISOString();
        dbPut(STORE_BOOKS, state.activeBook).catch(() => {});
      }
      if (state.fcNearPage && state.activeTab === 'flashcards') {
        renderFlashcardsUI();
      }
    }

    const range = [closestPage, closestPage + 1, closestPage - 1, closestPage + 2, closestPage - 2]
      .filter((p) => p >= 1 && p <= total);
    for (const p of range) {
      ensurePageRendered(p);
    }
    unloadDistantPages(closestPage);
  }

  function scrollToPage(pageNum, behavior = 'smooth') {
    const total = getTotalPages();
    if (!hasActiveDocument() || total <= 0) return;
    flushMemoTextSave();
    const clamped = Math.max(1, Math.min(total, pageNum));
    const slot = state.pageSlots.get(clamped);
    if (!slot) return;
    state.currentPage = clamped;
    updatePageNavIndicators();
    syncMemoSpaceToCurrentPage();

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
    if (clamped + 1 <= total) ensurePageRendered(clamped + 1);
    if (clamped - 1 >= 1) ensurePageRendered(clamped - 1);
  }

  function updatePageNavIndicators() {
    const total = getTotalPages();
    if (!hasActiveDocument() || total <= 0) return;
    const pInfo = getLogicalPageInfo(state.currentPage);
    if (pInfo.isSkipped) {
      $('inputPageNum').value = '';
      $('inputPageNum').placeholder = '-';
      $('labelTotalPages').textContent = `${pInfo.label} / ${pInfo.totalLogical}`;
    } else {
      $('inputPageNum').value = String(pInfo.logicalNum);
      $('inputPageNum').placeholder = '1';
      $('labelTotalPages').textContent = `/ ${pInfo.totalLogical}`;
    }
    $('inputPageNum').max = String(pInfo.totalLogical);
    $('labelZoom').textContent = `${Math.round(state.scale * 100)}%`;
    $('btnPrevPage').disabled = state.currentPage <= 1;
    $('btnNextPage').disabled = state.currentPage >= total;
    $('layerPopPage').textContent = pInfo.label;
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

      // 範囲切り抜き（単語カード化 / メモSpace貼付）
      if (state.pen.tool === 'snipCard' || state.pen.tool === 'snipMemo') {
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

      if ((state.pen.tool === 'snipCard' || state.pen.tool === 'snipMemo') && state.snipRect) {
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

      if ((state.pen.tool === 'snipCard' || state.pen.tool === 'snipMemo') && state.snipRect) {
        const mode = state.pen.tool;
        const r = state.snipRect;
        state.snipRect = null;
        redrawInkForPage(pageNum);
        const slot = state.pageSlots.get(pageNum);
        const pdfCanvas = slot && slot.pdfCanvas;
        const inkCanvas = slot && slot.inkCanvas;
        if (pdfCanvas && Math.abs(r.x2 - r.x1) > 0.02 && Math.abs(r.y2 - r.y1) > 0.02) {
          const sx = Math.min(r.x1, r.x2) * pdfCanvas.width;
          const sy = Math.min(r.y1, r.y2) * pdfCanvas.height;
          const sw = Math.abs(r.x2 - r.x1) * pdfCanvas.width;
          const sh = Math.abs(r.y2 - r.y1) * pdfCanvas.height;
          const crop = document.createElement('canvas');
          crop.width = Math.max(1, Math.floor(sw));
          crop.height = Math.max(1, Math.floor(sh));
          const cctx = crop.getContext('2d');
          cctx.drawImage(pdfCanvas, sx, sy, sw, sh, 0, 0, crop.width, crop.height);
          // 自分の手書きメモも含めて合成切り抜き！
          if (inkCanvas && inkCanvas.width > 1 && inkCanvas.height > 1) {
            const isx = Math.min(r.x1, r.x2) * inkCanvas.width;
            const isy = Math.min(r.y1, r.y2) * inkCanvas.height;
            const isw = Math.abs(r.x2 - r.x1) * inkCanvas.width;
            const ish = Math.abs(r.y2 - r.y1) * inkCanvas.height;
            cctx.drawImage(inkCanvas, isx, isy, isw, ish, 0, 0, crop.width, crop.height);
          }
          const dataUrl = crop.toDataURL('image/png');
          setPenTool('pen');
          if (!state.drawerOpen) toggleDrawerOpen(true);

          if (mode === 'snipMemo') {
            addImageToPageMemo(pageNum, dataUrl);
            state.currentPage = pageNum;
            state.memoView = 'current';
            switchDrawerTab('memo');
            showToast(`📎 P.${pageNum}の切り抜きをメモSpaceへ貼り付けました`);
          } else {
            state.pendingSnip = { imageBase64: dataUrl, page: pageNum };
            switchDrawerTab('flashcards');
            state.fcMode = 'create';
            $('inputFcPage').value = String(getLogicalPageInfo(pageNum).logicalNum || 1);
            renderFlashcardsUI();
            showToast(`✂️ P.${pageNum}の切り抜きを単語作成へ送りました`);
          }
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
    const hint = $('snipHintBanner');
    if (tool === 'snipCard') {
      hint.textContent = '✂️ 単語カードにしたい箇所をドラッグして四角く囲んでください';
      hint.classList.remove('hidden');
    } else if (tool === 'snipMemo') {
      hint.textContent = '📎 メモSpaceへ貼り付けたい図表や箇所をドラッグして囲んでください';
      hint.classList.remove('hidden');
    } else {
      hint.classList.add('hidden');
    }
    updatePxBadge();
  }

  function updatePxBadge() {
    const isHl = state.pen.tool === 'highlighter' || state.pen.tool === 'memoryMarker';
    $('labelCurrentPx').textContent = isHl ? `${state.pen.highlighterWidth}px` : `${state.pen.penWidth}px`;
  }

  function renderPenPresets() {
    const wrap = $('penPresetList');
    if (!wrap) return;
    wrap.innerHTML = '';
    const presets = (state.userData && state.userData.penPresets) || DEFAULT_PEN_PRESETS;
    for (const pr of presets) {
      const btn = document.createElement('button');
      btn.type = 'button';
      const isCur =
        state.pen.tool === pr.tool &&
        state.pen.color.toLowerCase() === pr.color.toLowerCase() &&
        ((pr.tool === 'highlighter' || pr.tool === 'memoryMarker')
          ? state.pen.highlighterWidth === pr.width
          : state.pen.penWidth === pr.width);
      btn.className = `tb-preset-pill${isCur ? ' active' : ''}`;
      btn.title = `${pr.name}（長押しまたは右クリックで削除）`;
      btn.innerHTML = `<span class="preset-swatch" style="background:${escapeHtml(pr.color)}"></span><span>${escapeHtml(pr.name)}</span>`;
      btn.addEventListener('click', () => {
        state.pen.color = pr.color;
        if (pr.tool === 'highlighter' || pr.tool === 'memoryMarker') {
          state.pen.highlighterWidth = pr.width;
          state.pen.highlighterMode = pr.hlMode || 'straight';
          $('inputHlWidthNum').value = String(pr.width);
          $('inputHlWidthRange').value = String(Math.min(48, pr.width));
        } else {
          state.pen.penWidth = pr.width;
          if (pr.shape) state.pen.shapePreset = pr.shape;
          $('inputPenWidthNum').value = String(pr.width);
          $('inputPenWidthRange').value = String(Math.min(24, pr.width));
        }
        setPenTool(pr.tool);
        renderColorPalette();
        renderPenPresets();
      });
      btn.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        if (!state.userData) return;
        if (!confirm(`マイペン「${pr.name}」を削除しますか？`)) return;
        state.userData.penPresets = presets.filter((item) => item.id !== pr.id);
        persistUserData();
        renderPenPresets();
      });
      wrap.appendChild(btn);
    }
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
      const curLogical = getLogicalPageInfo(state.currentPage).logicalNum;
      btn.className = `toc-item${curLogical === item.page ? ' active' : ''}`;
      btn.innerHTML = `<span>${escapeHtml(item.title)}</span><span>P.${item.page}</span>`;
      btn.addEventListener('click', () => {
        scrollToLogicalPage(item.page, 'smooth');
        $('tocOverlay').classList.add('hidden');
      });
      wrap.appendChild(btn);
    }
  }

  // =========================================================================
  // 8.5 ページ連携「メモSpace」エンジン（テキスト・ミニ手書き・切り抜き画像・横断一覧）
  // =========================================================================
  function getMemoRecord(pageNum, createIfMissing = false) {
    if (!state.userData) return null;
    if (!state.userData.pageMemos) state.userData.pageMemos = {};
    const pk = pageKeyOf(pageNum);
    let rec = state.userData.pageMemos[pk];
    if (!rec && createIfMissing) {
      rec = { text: '', sketches: [], images: [], updatedAt: new Date().toISOString() };
      state.userData.pageMemos[pk] = rec;
    }
    return rec || { text: '', sketches: [], images: [], updatedAt: '' };
  }

  function hasMemoContent(rec) {
    if (!rec) return false;
    return Boolean(
      (rec.text && rec.text.trim().length > 0) ||
      (rec.sketches && rec.sketches.length > 0) ||
      (rec.images && rec.images.length > 0)
    );
  }

  function flushMemoTextSave() {
    if (state.memoSaveTimer) {
      clearTimeout(state.memoSaveTimer);
      state.memoSaveTimer = null;
      saveMemoTextNow();
    }
  }

  function saveMemoTextNow() {
    if (!state.userData) return;
    const ta = $('inputMemoText');
    if (!ta) return;
    const text = ta.value;
    const pk = pageKeyOf(state.currentPage);
    const existing = state.userData.pageMemos[pk];
    if (!existing && !text.trim()) return;
    const rec = getMemoRecord(state.currentPage, true);
    rec.text = text;
    rec.updatedAt = new Date().toISOString();
    persistUserData();
    const st = $('memoSaveState');
    if (st) st.textContent = '保存済 ✓';
  }

  function addImageToPageMemo(pageNum, dataUrl) {
    if (!state.userData) return;
    const rec = getMemoRecord(pageNum, true);
    if (!Array.isArray(rec.images)) rec.images = [];
    rec.images.unshift({
      id: `mimg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      dataUrl,
      createdAt: new Date().toISOString(),
    });
    rec.updatedAt = new Date().toISOString();
    persistUserData();
    if (pageNum === state.currentPage) renderMemoSpaceUI();
  }

  function redrawMemoSketchCanvas() {
    const canvas = $('memoSketchCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!state.userData) return;
    const rec = getMemoRecord(state.currentPage, false);
    const list = (rec && rec.sketches) || [];

    const renderLine = (st) => {
      if (!st.points || st.points.length === 0) return;
      ctx.save();
      ctx.strokeStyle = st.color || '#1e293b';
      ctx.lineWidth = st.width || 2.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(st.points[0].x * canvas.width, st.points[0].y * canvas.height);
      if (st.points.length === 1) {
        ctx.lineTo(st.points[0].x * canvas.width + 0.1, st.points[0].y * canvas.height + 0.1);
      } else {
        for (let i = 1; i < st.points.length; i++) {
          ctx.lineTo(st.points[i].x * canvas.width, st.points[i].y * canvas.height);
        }
      }
      ctx.stroke();
      ctx.restore();
    };

    for (const st of list) renderLine(st);
    if (state.memoPadActiveStroke) renderLine(state.memoPadActiveStroke);
  }

  function syncMemoSpaceToCurrentPage() {
    if (!state.userData) return;
    const lbl = getLogicalPageInfo(state.currentPage).label;
    if (state.activeTab === 'memo') {
      renderMemoSpaceUI();
    } else {
      $('memoPageBadge').textContent = `${lbl} 専用`;
    }
  }

  function renderMemoSpaceUI() {
    if (!state.userData) return;
    const lbl = getLogicalPageInfo(state.currentPage).label;
    $('memoPageBadge').textContent = `${lbl} 専用`;

    document.querySelectorAll('[data-memoview]').forEach((b) => {
      b.classList.toggle('active', b.dataset.memoview === state.memoView);
    });
    $('memoCurrentView').classList.toggle('hidden', state.memoView !== 'current');
    $('memoIndexView').classList.toggle('hidden', state.memoView !== 'index');

    if (state.memoView === 'current') {
      const rec = getMemoRecord(state.currentPage, false);
      const ta = $('inputMemoText');
      if (document.activeElement !== ta || ta.dataset.page !== String(state.currentPage)) {
        ta.value = rec.text || '';
        ta.dataset.page = String(state.currentPage);
      }
      redrawMemoSketchCanvas();

      const imgs = (rec && rec.images) || [];
      $('memoImgCount').textContent = String(imgs.length);
      const gal = $('memoImageGallery');
      gal.innerHTML = '';
      if (imgs.length === 0) {
        gal.innerHTML = '<div class="muted-text" style="grid-column:1/-1;text-align:center;padding:8px 0;">「📎 ページから貼付」で図表や問題をここに貼れます</div>';
      } else {
        for (const item of imgs) {
          const card = document.createElement('div');
          card.className = 'memo-img-card';
          card.innerHTML = `
            <img src="${item.dataUrl}" alt="切り抜き" />
            <button type="button" class="memo-img-del" title="削除">✕</button>
          `;
          card.querySelector('img').addEventListener('click', () => {
            $('lightboxImg').src = item.dataUrl;
            $('imageLightboxModal').classList.remove('hidden');
          });
          card.querySelector('.memo-img-del').addEventListener('click', (e) => {
            e.stopPropagation();
            const targetRec = getMemoRecord(state.currentPage, true);
            targetRec.images = (targetRec.images || []).filter((im) => im.id !== item.id);
            targetRec.updatedAt = new Date().toISOString();
            persistUserData();
            renderMemoSpaceUI();
          });
          gal.appendChild(card);
        }
      }
    } else {
      // ページ横断メモ一覧
      const listEl = $('memoIndexList');
      listEl.innerHTML = '';
      const entries = Object.entries(state.userData.pageMemos || {})
        .map(([pk, rec]) => ({ page: parseInt(pk.replace('page_', ''), 10), rec }))
        .filter((item) => !Number.isNaN(item.page) && hasMemoContent(item.rec))
        .sort((a, b) => a.page - b.page);

      if (entries.length === 0) {
        listEl.innerHTML = '<div class="muted-box">まだメモSpaceに記録のあるページがありません。<br />「現在ページ」タブからテキストや手書き図解、切り抜き画像を記録してみてください。</div>';
        return;
      }

      for (const { page, rec } of entries) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `memo-index-item${page === state.currentPage ? ' current' : ''}`;
        const firstLine = (rec.text || '').split('\n').find((l) => l.trim()) || '（手書き・画像メモのみ）';
        const sketchBadge = rec.sketches && rec.sketches.length > 0 ? '<span>✍️手書き</span>' : '';
        const imgBadge = rec.images && rec.images.length > 0 ? `<span>🖼️${rec.images.length}枚</span>` : '';
        const pLbl = getLogicalPageInfo(page).label;
        btn.innerHTML = `
          <div class="memo-index-head">
            <strong style="color:#1d4ed8;">${escapeHtml(pLbl)}</strong>
            <div class="memo-index-badges">${sketchBadge}${imgBadge}</div>
          </div>
          <div class="memo-index-preview">${escapeHtml(firstLine)}</div>
        `;
        btn.addEventListener('click', () => {
          state.memoView = 'current';
          scrollToPage(page, 'smooth');
          renderMemoSpaceUI();
        });
        listEl.appendChild(btn);
      }
    }
  }

  function initMemoSketchPad() {
    const pad = $('memoSketchCanvas');
    pad.addEventListener('contextmenu', (e) => e.preventDefault());

    const getNorm = (e) => {
      const r = pad.getBoundingClientRect();
      return {
        x: Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)),
        y: Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)),
      };
    };

    pad.addEventListener('pointerdown', (e) => {
      if (!state.userData) return;
      if (isLikelyPalmTouch(e)) return;
      e.preventDefault();
      try { pad.setPointerCapture(e.pointerId); } catch {}
      state.memoPadDrawing = true;
      state.memoPadActiveStroke = {
        color: state.memoPadColor,
        width: 2.5,
        points: [getNorm(e)],
      };
      redrawMemoSketchCanvas();
    });

    pad.addEventListener('pointermove', (e) => {
      if (!state.memoPadDrawing || !state.memoPadActiveStroke) return;
      e.preventDefault();
      const events = typeof e.getCoalescedEvents === 'function' ? e.getCoalescedEvents() : [e];
      for (const ev of events) {
        state.memoPadActiveStroke.points.push(getNorm(ev));
      }
      redrawMemoSketchCanvas();
    });

    const finishMemoStroke = () => {
      if (!state.memoPadDrawing || !state.memoPadActiveStroke) return;
      state.memoPadDrawing = false;
      const finished = state.memoPadActiveStroke;
      state.memoPadActiveStroke = null;
      const rec = getMemoRecord(state.currentPage, true);
      if (!Array.isArray(rec.sketches)) rec.sketches = [];
      rec.sketches.push(finished);
      rec.updatedAt = new Date().toISOString();
      persistUserData();
      redrawMemoSketchCanvas();
    };

    pad.addEventListener('pointerup', finishMemoStroke);
    pad.addEventListener('pointercancel', finishMemoStroke);

    document.querySelectorAll('.memo-pad-color').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.memoPadColor = btn.dataset.memopadcolor;
        document.querySelectorAll('.memo-pad-color').forEach((b) => b.classList.toggle('active', b === btn));
      });
    });

    $('btnMemoPadUndo').addEventListener('click', () => {
      if (!state.userData) return;
      const rec = getMemoRecord(state.currentPage, false);
      if (!rec.sketches || rec.sketches.length === 0) return;
      rec.sketches.pop();
      rec.updatedAt = new Date().toISOString();
      persistUserData();
      redrawMemoSketchCanvas();
    });

    $('btnMemoPadClear').addEventListener('click', () => {
      if (!state.userData) return;
      if (!confirm(`P.${state.currentPage}のメモSpace手書きボードを消去しますか？`)) return;
      const rec = getMemoRecord(state.currentPage, true);
      rec.sketches = [];
      rec.updatedAt = new Date().toISOString();
      persistUserData();
      redrawMemoSketchCanvas();
    });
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
        const curLog = getLogicalPageInfo(state.currentPage).logicalNum || 1;
        if (state.fcNearPage && Math.abs(c.page - curLog) > 3) return false;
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
    const curLbl = getLogicalPageInfo(state.currentPage).label;
    $('labelFcNearPage').textContent = `現在ページ (${curLbl}) の前後3ページのみ絞り込む`;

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
        scrollToLogicalPage(card.page, 'smooth');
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
      $('btnQuizJumpPage').onclick = () => scrollToLogicalPage(card.page, 'smooth');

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
    $('btnGenJumpPage').onclick = () => scrollToLogicalPage(target.page, 'smooth');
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
    $('btnShufJumpPage').onclick = () => scrollToLogicalPage(q.page, 'smooth');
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
        qBtn.addEventListener('click', () => scrollToLogicalPage(q.refPage, 'smooth'));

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
          jmp.addEventListener('click', () => scrollToLogicalPage(q.refPage, 'smooth'));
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
    scrollToLogicalPage(ex.startPage, 'smooth');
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
    flushMemoTextSave();
    state.activeTab = tabId;
    document.querySelectorAll('.drawer-tab').forEach((b) => {
      b.classList.toggle('active', b.dataset.tab === tabId);
    });
    ['memo', 'flashcards', 'generator', 'cbt'].forEach((id) => {
      const panel = $(`tab-${id}`);
      panel.classList.toggle('hidden', !state.userData || id !== tabId);
    });
    $('drawerBody').scrollTop = 0;
    if (state.userData) {
      if (tabId === 'memo') renderMemoSpaceUI();
      else if (tabId === 'flashcards') renderFlashcardsUI();
      else if (tabId === 'generator') renderGeneratorUI();
      else if (tabId === 'cbt') renderCbtUI();
    }
  }

  function updateBookLoadedUI() {
    const loaded = hasActiveDocument();
    const isNote = Boolean(loaded && state.activeBook && state.activeBook.bookType === 'note');
    $('headerBookTitle').textContent = loaded ? state.activeBook.title : '汎用デジタル教科書';
    $('btnOpenNoteEdit').classList.toggle('hidden', !isNote);
    $('btnAddNotePage').classList.toggle('hidden', !isNote);
    $('emptyViewerState').classList.toggle('hidden', loaded);
    $('pagesFlow').classList.toggle('hidden', !loaded);
    $('drawerNoBookNotice').classList.toggle('hidden', loaded);
    renderPenPresets();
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
      const logicalP = parseInt(e.target.value, 10);
      if (!Number.isNaN(logicalP)) scrollToLogicalPage(logicalP, 'smooth');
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
      flushMemoTextSave();
      const payload = {
        ...state.userData,
        _metaBackup: {
          title: state.activeBook.title,
          bookType: state.activeBook.bookType || 'pdf',
          noteConfig: state.activeBook.noteConfig || null,
          totalPages: state.activeBook.totalPages,
          exportedAt: new Date().toISOString(),
        },
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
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
        state.userData = normalizeUserData(parsed, state.activeBook.bookHash);
        await persistUserData();
        updateBookLoadedUI();
        redrawAllVisibleInks();
        syncMemoSpaceToCurrentPage();
        showToast('バックアップから手書き・メモSpace・学習履歴を復元しました');
      } catch {
        alert('バックアップの復元に失敗しました。');
      }
      e.target.value = '';
    });

    // 自作ノートのページ追加ボタン
    $('btnAddNotePage').addEventListener('click', insertPageIntoActiveNote);

    // 本棚アクション（フォルダー作成・新規ノート作成・PDF選択・移動モーダル）
    $('btnTriggerPdfUpload').addEventListener('click', () => $('inputPdfFile').click());

    $('btnShowCreateFolder').addEventListener('click', () => {
      $('createNotePanel').classList.add('hidden');
      $('createFolderPanel').classList.toggle('hidden');
      if (!$('createFolderPanel').classList.contains('hidden')) $('inputFolderName').focus();
    });
    $('btnCancelCreateFolder').addEventListener('click', () => $('createFolderPanel').classList.add('hidden'));

    document.querySelectorAll('.fcolor-dot').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.newFolderColor = btn.dataset.fcolor;
        document.querySelectorAll('.fcolor-dot').forEach((b) => b.classList.toggle('active', b === btn));
      });
    });

    $('createFolderPanel').addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = $('inputFolderName').value.trim();
      if (!name) return;
      const folder = {
        id: `fld_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name,
        parentId: state.currentFolderId || null,
        color: state.newFolderColor || '#2563eb',
        createdAt: new Date().toISOString(),
      };
      await dbPut(STORE_FOLDERS, folder);
      $('inputFolderName').value = '';
      $('createFolderPanel').classList.add('hidden');
      await refreshBookshelf();
      showToast(`📁 フォルダー「${name}」を作成しました`);
    });

    // トースト型本棚のハンドル・背景タップ閉じる
    $('shelfDragHandle').addEventListener('click', () => $('bookshelfModal').classList.add('hidden'));
    $('bookshelfModal').addEventListener('click', (e) => {
      if (e.target === $('bookshelfModal')) $('bookshelfModal').classList.add('hidden');
    });

    // ノート新規作成＆設定編集パネル
    $('btnShowCreateNote').addEventListener('click', () => openNoteEditorPanel(null));
    $('btnOpenNoteEdit').addEventListener('click', () => {
      if (!state.activeBook || state.activeBook.bookType !== 'note') return;
      refreshBookshelf().then(() => {
        $('bookshelfModal').classList.remove('hidden');
        openNoteEditorPanel(state.activeBook);
      });
    });
    $('btnCancelCreateNote').addEventListener('click', () => {
      state.editingNoteHash = null;
      $('createNotePanel').classList.add('hidden');
    });
    $('btnCancelCreateNote2').addEventListener('click', () => {
      state.editingNoteHash = null;
      $('createNotePanel').classList.add('hidden');
    });

    // ノートタイトル入力時に表紙30種プレビューの印字文字もリアルタイム更新
    $('inputNoteTitle').addEventListener('input', () => {
      renderCoverTemplateGallery();
    });

    // 方眼・ドット・罫線間隔(mm)スライダー＆数値同期
    const syncNoteSpacing = (val) => {
      const v = Math.max(3, Math.min(15, parseFloat(val) || 5));
      $('inputNoteSpacingNum').value = String(v);
      $('inputNoteSpacingRange').value = String(v);
    };
    $('inputNoteSpacingNum').addEventListener('input', (e) => syncNoteSpacing(e.target.value));
    $('inputNoteSpacingRange').addEventListener('input', (e) => syncNoteSpacing(e.target.value));

    // 用紙背景色パレット＆カスタムカラー
    document.querySelectorAll('.bgcolor-dot').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.selectedNoteBgColor = btn.dataset.bgcolor;
        $('inputNoteBgColor').value = state.selectedNoteBgColor;
        document.querySelectorAll('.bgcolor-dot').forEach((b) => b.classList.toggle('active', b === btn));
      });
    });
    $('inputNoteBgColor').addEventListener('input', (e) => {
      state.selectedNoteBgColor = e.target.value;
      document.querySelectorAll('.bgcolor-dot').forEach((b) => b.classList.remove('active'));
    });

    $('createNotePanel').addEventListener('submit', async (e) => {
      e.preventDefault();
      await createOrUpdateNoteFromForm();
    });

    // マイペン・プリセット登録ボタン
    $('btnSavePenPreset').addEventListener('click', () => {
      if (!state.userData) return;
      const presets = state.userData.penPresets || [];
      if (presets.length >= 6) {
        alert('マイペンは最大6本まで登録できます。不要なペンを長押し（または右クリック）で削除してから追加してください。');
        return;
      }
      const isHl = state.pen.tool === 'highlighter' || state.pen.tool === 'memoryMarker';
      const w = isHl ? state.pen.highlighterWidth : state.pen.penWidth;
      const toolShort = { pen: 'ペン', highlighter: '蛍光', memoryMarker: '暗記', shape: '図形' }[state.pen.tool] || 'ペン';
      const defaultLabel = `${toolShort} ${w}px`;
      const name = prompt('マイペンに表示する短い名前を入力してください', defaultLabel);
      if (!name || !name.trim()) return;
      presets.push({
        id: `pr_${Date.now()}`,
        name: name.trim().slice(0, 12),
        tool: ['pen', 'highlighter', 'memoryMarker', 'shape'].includes(state.pen.tool) ? state.pen.tool : 'pen',
        color: state.pen.color,
        width: w,
        hlMode: state.pen.highlighterMode,
        shape: state.pen.shapePreset,
      });
      state.userData.penPresets = presets;
      persistUserData();
      renderPenPresets();
      showToast(`🖊️ マイペン「${name.trim()}」を登録しました`);
    });

    // スキップページ（論理ページ番号）設定モーダル操作
    $('btnOpenPageConfig').addEventListener('click', openPageConfigModal);
    $('btnClosePageConfig').addEventListener('click', () => $('pageConfigModal').classList.add('hidden'));

    $('btnSetCurrentAsPage1').addEventListener('click', () => {
      const skipCount = Math.max(0, state.currentPage - 1);
      $('inputSkipFront').value = String(skipCount);
      const cfg = { skipFront: skipCount, skippedPages: getPageConfig().skippedPages.filter((p) => p > skipCount) };
      $('chkSkipCurrentPage').checked = false;
      renderSkippedPagesBadges(cfg);
      showToast(`${state.currentPage}枚目を「P.1」に設定しました（「設定を適用」で確定）`);
    });

    $('inputSkipFront').addEventListener('input', () => {
      const sf = Math.max(0, parseInt($('inputSkipFront').value, 10) || 0);
      const curCfg = getPageConfig();
      renderSkippedPagesBadges({ skipFront: sf, skippedPages: curCfg.skippedPages });
    });

    $('btnResetPageConfig').addEventListener('click', async () => {
      if (!state.activeBook) return;
      state.activeBook.pageConfig = { skipFront: 0, skippedPages: [] };
      await dbPut(STORE_BOOKS, state.activeBook);
      $('pageConfigModal').classList.add('hidden');
      refreshAllPageBadges();
      showToast('ページ番号設定を標準（1枚目＝P.1）にリセットしました');
    });

    $('btnSavePageConfig').addEventListener('click', async () => {
      if (!state.activeBook) return;
      const sf = Math.max(0, parseInt($('inputSkipFront').value, 10) || 0);
      const set = new Set(getPageConfig().skippedPages.filter((p) => p > sf));
      if ($('chkSkipCurrentPage').checked) {
        if (state.currentPage > sf) set.add(state.currentPage);
      } else {
        set.delete(state.currentPage);
      }
      state.activeBook.pageConfig = {
        skipFront: sf,
        skippedPages: Array.from(set).sort((a, b) => a - b),
      };
      await dbPut(STORE_BOOKS, state.activeBook);
      $('pageConfigModal').classList.add('hidden');
      refreshAllPageBadges();
      showToast('✓ ページ番号（スキップ設定）を適用しました');
    });

    // 全ページ・サムネイル一覧
    $('btnOpenThumbnails').addEventListener('click', openThumbnailModal);
    $('btnCloseThumbnails').addEventListener('click', () => $('thumbnailModal').classList.add('hidden'));

    // 全教材横断検索
    $('btnGlobalSearch').addEventListener('click', () => {
      $('globalSearchModal').classList.remove('hidden');
      $('inputGlobalSearch').focus();
    });
    $('btnCloseGlobalSearch').addEventListener('click', () => $('globalSearchModal').classList.add('hidden'));
    $('inputGlobalSearch').addEventListener('input', (e) => runGlobalSearch(e.target.value));

    // 手書き合成済みPDF／PNG書き出し
    $('btnExportPdf').addEventListener('click', () => {
      if (!hasActiveDocument()) {
        showToast('先にPDFまたはノートを開いてください');
        return;
      }
      $('exportModal').classList.remove('hidden');
    });
    $('btnCloseExport').addEventListener('click', () => $('exportModal').classList.add('hidden'));
    $('btnCancelExport').addEventListener('click', () => $('exportModal').classList.add('hidden'));
    $('selectExportFormat').addEventListener('change', (e) => {
      $('exportScopeWrap').classList.toggle('hidden', e.target.value === 'png');
    });
    $('selectExportScope').addEventListener('change', (e) => {
      $('inputExportRange').classList.toggle('hidden', e.target.value !== 'range');
    });
    $('btnRunExport').addEventListener('click', executeExport);

    // ヘッダー常駐タイマー＆ポモドーロ時計
    $('btnHeaderTimerMode').addEventListener('click', () => {
      const order = ['stopwatch', 'pomodoro', 'exam60'];
      state.headerTimerMode = order[(order.indexOf(state.headerTimerMode) + 1) % order.length];
      resetHeaderTimer();
    });
    $('btnHeaderTimerToggle').addEventListener('click', toggleHeaderTimer);
    $('btnHeaderTimerReset').addEventListener('click', resetHeaderTimer);
    updateHeaderTimerUI();

    // 教材フォルダー移動モーダル
    const closeMoveModal = () => {
      state.movingBookHash = null;
      $('moveBookModal').classList.add('hidden');
    };
    $('btnCloseMoveModal').addEventListener('click', closeMoveModal);
    $('btnCancelMove').addEventListener('click', closeMoveModal);
    $('btnConfirmMove').addEventListener('click', async () => {
      if (!state.movingBookHash) return;
      const targetBook = state.books.find((b) => b.bookHash === state.movingBookHash);
      if (targetBook) {
        const dest = $('selectMoveDestination').value || null;
        targetBook.folderId = dest;
        await dbPut(STORE_BOOKS, targetBook);
        if (state.activeBook && state.activeBook.bookHash === targetBook.bookHash) {
          state.activeBook.folderId = dest;
        }
        showToast('📁 教材を移動しました');
      }
      closeMoveModal();
      await refreshBookshelf();
    });

    // メモSpace 操作イベント
    document.querySelectorAll('[data-memoview]').forEach((btn) => {
      btn.addEventListener('click', () => {
        flushMemoTextSave();
        state.memoView = btn.dataset.memoview;
        renderMemoSpaceUI();
      });
    });

    $('inputMemoText').addEventListener('input', () => {
      $('memoSaveState').textContent = '入力中...';
      clearTimeout(state.memoSaveTimer);
      state.memoSaveTimer = setTimeout(saveMemoTextNow, 350);
    });
    $('inputMemoText').addEventListener('blur', flushMemoTextSave);

    $('btnClearMemoText').addEventListener('click', () => {
      if (!state.userData) return;
      if (!confirm(`P.${state.currentPage}のテキストメモをすべて消去しますか？`)) return;
      $('inputMemoText').value = '';
      saveMemoTextNow();
    });

    document.querySelectorAll('.memo-fmt-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ta = $('inputMemoText');
        const snippets = {
          heading: '\n■ 見出し\n',
          bullet: '\n・',
          formula: '\n【公式】',
          code: '\n---\n// コード・手順メモ\n\n---\n',
        };
        const ins = snippets[btn.dataset.fmt] || '';
        const start = ta.selectionStart || ta.value.length;
        const end = ta.selectionEnd || ta.value.length;
        ta.value = ta.value.slice(0, start) + ins + ta.value.slice(end);
        ta.focus();
        ta.selectionStart = ta.selectionEnd = start + ins.length;
        saveMemoTextNow();
      });
    });

    const triggerSnipToMemo = () => {
      setPenTool('snipMemo');
      showToast('📎 左側のページ上で貼りたい箇所を囲んでください');
    };
    $('btnMemoStartSnip').addEventListener('click', triggerSnipToMemo);
    $('btnMemoStartSnip2').addEventListener('click', triggerSnipToMemo);

    // 切り抜き画像ライトボックス閉じる
    $('btnCloseLightbox').addEventListener('click', () => $('imageLightboxModal').classList.add('hidden'));
    $('imageLightboxModal').addEventListener('click', (e) => {
      if (e.target === $('imageLightboxModal')) $('imageLightboxModal').classList.add('hidden');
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
  // 13.5 v5新機能モジュール（スキップページ設定・サムネイル一覧・横断検索・タイマー・PDF書き出し）
  // =========================================================================

  // --- A. スキップページ（論理ページ番号・ノンブル補正）モーダル ---
  function openPageConfigModal() {
    if (!hasActiveDocument()) {
      showToast('先にPDFまたはノートを開いてください');
      return;
    }
    const cfg = getPageConfig();
    $('inputSkipFront').value = String(cfg.skipFront);
    $('pageConfigCurrentStatus').textContent = `${state.currentPage}枚目（現在表示：${getLogicalPageInfo(state.currentPage).label}）`;
    $('labelSkipCurrentPage').textContent = `現在表示中のページ（${state.currentPage}枚目）を個別にスキップ対象にする`;
    $('chkSkipCurrentPage').checked = isPhysicalPageSkipped(state.currentPage);
    renderSkippedPagesBadges(cfg);
    $('pageConfigModal').classList.remove('hidden');
  }

  function renderSkippedPagesBadges(cfg) {
    const wrap = $('skippedPagesBadges');
    wrap.innerHTML = '';
    const list = [];
    for (let p = 1; p <= cfg.skipFront; p++) list.push({ page: p, reason: '前付一括' });
    for (const p of cfg.skippedPages) {
      if (p > cfg.skipFront) list.push({ page: p, reason: '個別指定' });
    }
    if (list.length === 0) {
      wrap.innerHTML = '<span class="muted-text">スキップされているページはありません（1枚目＝P.1）</span>';
      return;
    }
    for (const item of list) {
      const pill = document.createElement('span');
      pill.className = 'skip-pill';
      pill.innerHTML = `<span>${item.page}枚目 (${item.reason})</span><button type="button" title="解除">✕</button>`;
      pill.querySelector('button').addEventListener('click', () => {
        if (item.page <= cfg.skipFront) {
          cfg.skipFront = Math.max(0, item.page - 1);
          $('inputSkipFront').value = String(cfg.skipFront);
        } else {
          cfg.skippedPages = cfg.skippedPages.filter((x) => x !== item.page);
        }
        $('chkSkipCurrentPage').checked = item.page <= cfg.skipFront || cfg.skippedPages.includes(state.currentPage);
        renderSkippedPagesBadges(cfg);
      });
      wrap.appendChild(pill);
    }
  }

  // --- B. 全ページ・サムネイル一覧（ジャンプ・複製・順序並べ替え・削除） ---
  async function openThumbnailModal() {
    if (!hasActiveDocument()) {
      showToast('先にPDFまたはノートを開いてください');
      return;
    }
    const total = getTotalPages();
    const isNote = state.activeBook.bookType === 'note';
    $('thumbnailModalSub').textContent = isNote
      ? 'タップでジャンプ ／ 下部ボタンでページの複製・並べ替え・削除ができます'
      : 'ページをタップするとそのページへ即座にジャンプします';

    const grid = $('thumbnailGrid');
    grid.innerHTML = '';
    $('thumbnailModal').classList.remove('hidden');

    for (let p = 1; p <= total; p++) {
      const pInfo = getLogicalPageInfo(p);
      const hasMemo = hasMemoContent(getMemoRecord(p, false));
      const card = document.createElement('div');
      card.className = `thumb-card${p === state.currentPage ? ' active' : ''}${pInfo.isSkipped ? ' skipped-card' : ''}`;

      const previewBox = document.createElement('div');
      previewBox.className = 'thumb-preview-box';
      previewBox.innerHTML = `<span class="muted-text">P.${p}</span>`;

      const meta = document.createElement('div');
      meta.className = 'thumb-meta';
      meta.innerHTML = `<span>${escapeHtml(pInfo.label)} <small class="muted-text">(${p}枚目)</small></span><span>${hasMemo ? '🗒️' : ''}</span>`;

      card.appendChild(previewBox);
      card.appendChild(meta);

      if (isNote) {
        const act = document.createElement('div');
        act.className = 'thumb-actions';
        act.innerHTML = `
          <button class="layer-icon-btn btn-pg-up" type="button" title="前へ移動" ${p <= 1 ? 'disabled' : ''}>◀</button>
          <button class="layer-icon-btn btn-pg-down" type="button" title="後ろへ移動" ${p >= total ? 'disabled' : ''}>▶</button>
          <button class="layer-icon-btn btn-pg-dup" type="button" title="このページを複製">⧉</button>
          <button class="layer-icon-btn btn-pg-del" type="button" title="このページを削除" ${total <= 1 ? 'disabled' : ''}>🗑</button>
        `;
        act.querySelector('.btn-pg-up').addEventListener('click', (e) => { e.stopPropagation(); swapNotePages(p, p - 1); });
        act.querySelector('.btn-pg-down').addEventListener('click', (e) => { e.stopPropagation(); swapNotePages(p, p + 1); });
        act.querySelector('.btn-pg-dup').addEventListener('click', (e) => { e.stopPropagation(); duplicateNotePage(p); });
        act.querySelector('.btn-pg-del').addEventListener('click', (e) => { e.stopPropagation(); deleteNotePage(p); });
        card.appendChild(act);
      }

      card.addEventListener('click', () => {
        $('thumbnailModal').classList.add('hidden');
        scrollToPage(p, 'smooth');
      });

      grid.appendChild(card);

      // 非同期で縮小プレビューを生成して差し込み
      renderCompositePageDataUrl(p, 0.24, 0.7).then((url) => {
        if (url) previewBox.innerHTML = `<img src="${url}" alt="${escapeHtml(pInfo.label)}" />`;
      }).catch(() => {});
    }
  }

  async function swapNotePages(pA, pB) {
    if (!state.activeBook || state.activeBook.bookType !== 'note') return;
    const total = getTotalPages();
    if (pA < 1 || pB < 1 || pA > total || pB > total) return;
    flushMemoTextSave();

    const kA = pageKeyOf(pA);
    const kB = pageKeyOf(pB);
    const tmpS = state.userData.strokes[kA];
    state.userData.strokes[kA] = state.userData.strokes[kB] || {};
    state.userData.strokes[kB] = tmpS || {};

    const tmpM = state.userData.pageMemos[kA];
    state.userData.pageMemos[kA] = state.userData.pageMemos[kB] || { text: '', sketches: [], images: [] };
    state.userData.pageMemos[kB] = tmpM || { text: '', sketches: [], images: [] };

    state.undoStacks = {};
    state.redoStacks = {};
    await persistUserData();
    buildContinuousPageSlots();
    updateVisiblePagesAndRender();
    openThumbnailModal();
    showToast(`${pA}枚目と${pB}枚目を入れ替えました`);
  }

  async function duplicateNotePage(targetPage) {
    if (!state.activeBook || state.activeBook.bookType !== 'note') return;
    flushMemoTextSave();
    const oldTotal = getTotalPages();
    const newTotal = oldTotal + 1;

    for (let p = oldTotal; p > targetPage; p--) {
      state.userData.strokes[pageKeyOf(p + 1)] = state.userData.strokes[pageKeyOf(p)] || {};
      state.userData.pageMemos[pageKeyOf(p + 1)] = state.userData.pageMemos[pageKeyOf(p)] || { text: '', sketches: [], images: [] };
    }
    state.userData.strokes[pageKeyOf(targetPage + 1)] = JSON.parse(JSON.stringify(state.userData.strokes[pageKeyOf(targetPage)] || {}));
    state.userData.pageMemos[pageKeyOf(targetPage + 1)] = JSON.parse(JSON.stringify(state.userData.pageMemos[pageKeyOf(targetPage)] || { text: '', sketches: [], images: [] }));

    state.activeBook.totalPages = newTotal;
    state.undoStacks = {};
    state.redoStacks = {};
    await dbPut(STORE_BOOKS, state.activeBook);
    await persistUserData();
    buildContinuousPageSlots();
    updatePageNavIndicators();
    updateVisiblePagesAndRender();
    openThumbnailModal();
    showToast(`⧉ ${targetPage}枚目を複製しました`);
  }

  async function deleteNotePage(targetPage) {
    if (!state.activeBook || state.activeBook.bookType !== 'note') return;
    const oldTotal = getTotalPages();
    if (oldTotal <= 1) return;
    if (!confirm(`${targetPage}枚目のページと手書き・メモを削除しますか？`)) return;
    flushMemoTextSave();

    for (let p = targetPage; p < oldTotal; p++) {
      state.userData.strokes[pageKeyOf(p)] = state.userData.strokes[pageKeyOf(p + 1)] || {};
      state.userData.pageMemos[pageKeyOf(p)] = state.userData.pageMemos[pageKeyOf(p + 1)] || { text: '', sketches: [], images: [] };
    }
    delete state.userData.strokes[pageKeyOf(oldTotal)];
    delete state.userData.pageMemos[pageKeyOf(oldTotal)];

    const newTotal = oldTotal - 1;
    state.activeBook.totalPages = newTotal;
    state.currentPage = Math.min(newTotal, state.currentPage);
    state.undoStacks = {};
    state.redoStacks = {};
    await dbPut(STORE_BOOKS, state.activeBook);
    await persistUserData();
    buildContinuousPageSlots();
    updatePageNavIndicators();
    syncMemoSpaceToCurrentPage();
    updateVisiblePagesAndRender();
    openThumbnailModal();
    showToast(`🗑 ${targetPage}枚目を削除しました`);
  }

  // --- C. 全教材横断キーワード検索（メモSpace・単語カード・目次・タイトル） ---
  async function runGlobalSearch(rawQuery) {
    const q = String(rawQuery || '').trim().toLowerCase();
    const listEl = $('globalSearchResults');
    const statsEl = $('globalSearchStats');
    listEl.innerHTML = '';

    if (!q) {
      statsEl.textContent = 'キーワードを入力すると全教材から即座に検索します';
      return;
    }

    const allBooks = await dbGetAll(STORE_BOOKS);
    const allUsers = await dbGetAll(STORE_USER);
    const userMap = new Map(allUsers.map((u) => [u.bookHash, u]));

    const hits = [];
    for (const book of allBooks) {
      const udata = userMap.get(book.bookHash);
      // 1. 書籍タイトル一致
      if ((book.title || '').toLowerCase().includes(q)) {
        hits.push({
          book,
          type: '教材タイトル',
          physPage: book.lastPage || 1,
          pageLabel: 'トップ',
          snippet: book.title,
          targetTab: 'memo',
        });
      }
      if (!udata) continue;

      // 2. メモSpaceテキスト一致
      for (const [pk, rec] of Object.entries(udata.pageMemos || {})) {
        if (rec && rec.text && rec.text.toLowerCase().includes(q)) {
          const phys = parseInt(pk.replace('page_', ''), 10) || 1;
          const pInfo = getLogicalPageInfo(phys, book);
          hits.push({
            book,
            type: '🗒️ メモSpace',
            physPage: phys,
            pageLabel: pInfo.label,
            snippet: rec.text,
            targetTab: 'memo',
          });
        }
      }

      // 3. 単語カード一致（パック＋自作）
      const cards = [
        ...((udata.pack && udata.pack.flashcards) || []),
        ...(udata.customFlashcards || []),
      ];
      for (const c of cards) {
        if (`${c.front} ${c.back} ${c.category}`.toLowerCase().includes(q)) {
          hits.push({
            book,
            type: '🗂️ 単語カード',
            logicalPage: c.page || 1,
            pageLabel: `P.${c.page || 1}`,
            snippet: `${c.front} ／ ${c.back}`,
            targetTab: 'flashcards',
          });
        }
      }

      // 4. 目次一致
      for (const t of (udata.pack && udata.pack.toc) || []) {
        if ((t.title || '').toLowerCase().includes(q)) {
          hits.push({
            book,
            type: '📑 目次',
            logicalPage: t.page || 1,
            pageLabel: `P.${t.page || 1}`,
            snippet: t.title,
            targetTab: 'memo',
          });
        }
      }
    }

    statsEl.textContent = `検索結果：${hits.length}件ヒット`;
    if (hits.length === 0) {
      listEl.innerHTML = '<div class="muted-box">該当するメモ・単語・教材が見つかりませんでした。</div>';
      return;
    }

    for (const h of hits.slice(0, 60)) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'search-hit-card';
      btn.innerHTML = `
        <div class="search-hit-top">
          <strong>${escapeHtml(h.book.title)} <span class="badge blue">${escapeHtml(h.type)}</span></strong>
          <strong style="color:#2563eb;">${escapeHtml(h.pageLabel)}</strong>
        </div>
        <div class="search-hit-body">${escapeHtml(h.snippet)}</div>
      `;
      btn.addEventListener('click', async () => {
        $('globalSearchModal').classList.add('hidden');
        if (!state.activeBook || state.activeBook.bookHash !== h.book.bookHash) {
          await openBookFromShelf(h.book);
        }
        if (h.physPage) {
          scrollToPage(h.physPage, 'smooth');
        } else if (h.logicalPage) {
          scrollToLogicalPage(h.logicalPage, 'smooth');
        }
        switchDrawerTab(h.targetTab || 'memo');
      });
      listEl.appendChild(btn);
    }
  }

  // --- D. ヘッダー常駐タイマー＆ポモドーロ時計（Web Audio完了チャイム付き） ---
  function playTimerChime() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      [523.25, 659.25, 783.99].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.12, ctx.currentTime + idx * 0.16);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.16 + 0.45);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + idx * 0.16);
        osc.stop(ctx.currentTime + idx * 0.16 + 0.46);
      });
    } catch {}
  }

  function updateHeaderTimerUI() {
    const modeBtn = $('btnHeaderTimerMode');
    const valEl = $('labelHeaderTimer');
    const togBtn = $('btnHeaderTimerToggle');
    if (!modeBtn || !valEl || !togBtn) return;

    const labels = { stopwatch: '⏱ 学習', pomodoro: '🍅 25分', exam60: '📝 60分' };
    modeBtn.textContent = labels[state.headerTimerMode] || '⏱ 学習';
    valEl.textContent = formatTimer(state.headerTimerSeconds);
    valEl.classList.toggle('running', state.headerTimerRunning);
    valEl.classList.toggle('danger', state.headerTimerMode !== 'stopwatch' && state.headerTimerSeconds > 0 && state.headerTimerSeconds <= 180);
    togBtn.textContent = state.headerTimerRunning ? '⏸' : '▶';
  }

  function resetHeaderTimer() {
    clearInterval(state.headerTimerInterval);
    state.headerTimerRunning = false;
    if (state.headerTimerMode === 'pomodoro') state.headerTimerSeconds = 25 * 60;
    else if (state.headerTimerMode === 'exam60') state.headerTimerSeconds = 60 * 60;
    else state.headerTimerSeconds = 0;
    updateHeaderTimerUI();
  }

  function toggleHeaderTimer() {
    if (state.headerTimerRunning) {
      clearInterval(state.headerTimerInterval);
      state.headerTimerRunning = false;
      updateHeaderTimerUI();
      return;
    }
    state.headerTimerRunning = true;
    updateHeaderTimerUI();
    state.headerTimerInterval = setInterval(() => {
      if (state.headerTimerMode === 'stopwatch') {
        state.headerTimerSeconds += 1;
      } else {
        state.headerTimerSeconds -= 1;
        if (state.headerTimerSeconds <= 0) {
          state.headerTimerSeconds = 0;
          clearInterval(state.headerTimerInterval);
          state.headerTimerRunning = false;
          playTimerChime();
          showToast('⏰ タイマーが終了しました！お疲れ様でした！');
        }
      }
      updateHeaderTimerUI();
    }, 1000);
  }

  // --- E. 手書き合成済みPDF／PNG書き出しエンジン（依存ゼロ・純正PDF 1.4バイナリ生成） ---
  async function renderCompositePageDataUrl(pageNum, renderScale = 1.5, jpegQuality = 0.88) {
    if (!hasActiveDocument()) return null;
    const off = document.createElement('canvas');

    if (state.activeBook.bookType === 'note') {
      const cfg = state.activeBook.noteConfig || { width: 595, height: 842 };
      const w = Math.floor((cfg.width || 595) * renderScale);
      const h = Math.floor((cfg.height || 842) * renderScale);
      off.width = w;
      off.height = h;
      const ctx = off.getContext('2d');
      drawNoteTemplateToCanvas(ctx, w, h, cfg, pageNum);
      drawAllVisibleStrokesOnContext(ctx, pageNum, w, h, renderScale);
      return off.toDataURL('image/jpeg', jpegQuality);
    }

    if (state.pdfDoc) {
      const page = await state.pdfDoc.getPage(pageNum);
      const vp = page.getViewport({ scale: renderScale });
      const w = Math.floor(vp.width);
      const h = Math.floor(vp.height);
      off.width = w;
      off.height = h;
      const ctx = off.getContext('2d');
      await page.render({ canvasContext: ctx, viewport: vp }).promise;
      drawAllVisibleStrokesOnContext(ctx, pageNum, w, h, renderScale);
      return off.toDataURL('image/jpeg', jpegQuality);
    }
    return null;
  }

  function drawAllVisibleStrokesOnContext(ctx, pageNum, w, h, customScale) {
    if (!state.userData) return;
    const prevScale = state.scale;
    state.scale = customScale;
    const pStrokes = getStrokesForPage(pageNum);
    for (const layer of state.userData.layers) {
      if (!layer.visible) continue;
      for (const st of pStrokes[layer.id] || []) {
        drawStroke(ctx, st, w, h, false);
      }
    }
    state.scale = prevScale;
  }

  // JPEG画像配列から完全準拠のマルチページPDF 1.4バイナリを生成
  function buildPdfFromJpegPages(pages) {
    const encoder = new TextEncoder();
    const chunks = [];
    let byteOffset = 0;
    const xref = [0];

    const pushStr = (s) => {
      const b = encoder.encode(s);
      chunks.push(b);
      byteOffset += b.length;
    };
    const pushBytes = (u8) => {
      chunks.push(u8);
      byteOffset += u8.length;
    };
    const startObj = (id) => {
      xref[id] = byteOffset;
      pushStr(`${id} 0 obj\n`);
    };

    pushStr('%PDF-1.4\n');
    const n = pages.length;
    // Object 1: Catalog, Object 2: Pages
    // Each page i (0..n-1) uses 3 objects: Page(3+3i), Content(4+3i), Image(5+3i)
    startObj(1);
    pushStr('<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

    const kids = [];
    for (let i = 0; i < n; i++) kids.push(`${3 + i * 3} 0 R`);
    startObj(2);
    pushStr(`<< /Type /Pages /Kids [${kids.join(' ')}] /Count ${n} >>\nendobj\n`);

    for (let i = 0; i < n; i++) {
      const { jpegBytes, widthPt, heightPt, imgW, imgH } = pages[i];
      const pageObj = 3 + i * 3;
      const contentObj = 4 + i * 3;
      const imgObj = 5 + i * 3;

      startObj(pageObj);
      pushStr(
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${widthPt.toFixed(2)} ${heightPt.toFixed(2)}] ` +
        `/Resources << /XObject << /Im0 ${imgObj} 0 R >> >> /Contents ${contentObj} 0 R >>\nendobj\n`
      );

      const streamCmd = `q\n${widthPt.toFixed(2)} 0 0 ${heightPt.toFixed(2)} 0 0 cm\n/Im0 Do\nQ\n`;
      startObj(contentObj);
      pushStr(`<< /Length ${streamCmd.length} >>\nstream\n${streamCmd}endstream\nendobj\n`);

      startObj(imgObj);
      pushStr(
        `<< /Type /XObject /Subtype /Image /Width ${imgW} /Height ${imgH} ` +
        `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
      );
      pushBytes(jpegBytes);
      pushStr('\nendstream\nendobj\n');
    }

    const xrefStart = byteOffset;
    const totalObjs = 3 + n * 3;
    pushStr(`xref\n0 ${totalObjs}\n`);
    pushStr('0000000000 65535 f \n');
    for (let id = 1; id < totalObjs; id++) {
      pushStr(`${String(xref[id]).padStart(10, '0')} 00000 n \n`);
    }
    pushStr(`trailer\n<< /Size ${totalObjs} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`);
    return new Blob(chunks, { type: 'application/pdf' });
  }

  function dataUrlToUint8Array(dataUrl) {
    const b64 = dataUrl.split(',')[1];
    const bin = atob(b64);
    const len = bin.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }

  async function executeExport() {
    if (!hasActiveDocument()) return;
    const fmt = $('selectExportFormat').value;
    const scope = $('selectExportScope').value;
    const total = getTotalPages();
    const progEl = $('exportProgressText');
    const runBtn = $('btnRunExport');

    runBtn.disabled = true;
    progEl.classList.remove('hidden');

    try {
      if (fmt === 'png') {
        progEl.textContent = '高精細PNG画像を生成中...';
        const url = await renderCompositePageDataUrl(state.currentPage, 2.0, 0.95);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${state.activeBook.title}_P${state.currentPage}.png`;
        a.click();
        $('exportModal').classList.add('hidden');
        showToast('🖼️ PNG画像を書き出しました');
        return;
      }

      let targetPages = [];
      if (scope === 'current') {
        targetPages = [state.currentPage];
      } else if (scope === 'all') {
        const limit = Math.min(total, 50);
        for (let p = 1; p <= limit; p++) targetPages.push(p);
      } else {
        const raw = $('inputExportRange').value.trim();
        const m = raw.match(/^(\d+)\s*[-〜~]\s*(\d+)$/);
        if (m) {
          const s = Math.max(1, parseInt(m[1], 10));
          const e = Math.min(total, parseInt(m[2], 10));
          for (let p = Math.min(s, e); p <= Math.max(s, e); p++) targetPages.push(p);
        } else {
          const single = Math.max(1, Math.min(total, parseInt(raw, 10) || state.currentPage));
          targetPages = [single];
        }
      }

      const jpegPages = [];
      for (let i = 0; i < targetPages.length; i++) {
        const p = targetPages[i];
        progEl.textContent = `PDF合成中... (${i + 1} / ${targetPages.length}ページ)`;
        await new Promise((r) => setTimeout(r, 10));
        const dataUrl = await renderCompositePageDataUrl(p, 1.55, 0.86);
        if (!dataUrl) continue;
        const img = new Image();
        await new Promise((res) => { img.onload = res; img.src = dataUrl; });
        jpegPages.push({
          jpegBytes: dataUrlToUint8Array(dataUrl),
          widthPt: state.basePageWidth,
          heightPt: state.basePageHeight,
          imgW: img.naturalWidth,
          imgH: img.naturalHeight,
        });
      }

      const pdfBlob = buildPdfFromJpegPages(jpegPages);
      const url = URL.createObjectURL(pdfBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${state.activeBook.title}_手書き合成.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      $('exportModal').classList.add('hidden');
      showToast(`📄 手書き合成PDF（${jpegPages.length}ページ）を書き出しました`);
    } catch (err) {
      console.error('Export error:', err);
      alert('書き出し中にエラーが発生しました。ページ数を減らしてお試しください。');
    } finally {
      runBtn.disabled = false;
      progEl.classList.add('hidden');
    }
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
    initMemoSketchPad();
    renderColorPalette();
    updateBookLoadedUI();
    refreshBookshelf();
    initPwaSupport();
  });
})();

