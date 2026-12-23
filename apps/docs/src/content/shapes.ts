import { circle, rect, type Shape } from "../components/drawing/shape.js";

const chart = "M26 14v80h112";
const overlay = "M20 14h120v82H20Z";
const month = `${rect(34, 16, 92, 80)}M34 36h92M58 10v12M102 10v12`;
const review = rect(22, 14, 116, 66);

/**
 * One flat drawing per component page, on a 160 by 110 sheet. `catalog.test.ts` fails when a page
 * has none. Draw the outline a person would recognise the component by, and ink its working part.
 */
export const shapes: Record<string, Shape> = {
  // Actions
  button: { solid: rect(36, 38, 88, 34, 6), cut: "M60 55h40" },
  "toggle-button": {
    solid: rect(24, 38, 54, 34),
    line: rect(82, 38, 54, 34) + "M96 55h26",
    cut: "M38 55h26",
  },
  link: { line: "M40 52h80M40 62h80", solid: "M124 38h12v12h-3v-7l-9 9-2-2 9-9h-7Z" },
  "file-trigger": {
    line: "M52 14h38l20 20v62H52ZM90 14v20h20",
    solid: "M81 46 96 63H87V80H75V63H66Z",
  },
  "visually-hidden": { dash: rect(30, 34, 100, 42), line: "M46 55h68" },
  "keybinding-hint": {
    line: rect(24, 34, 48, 42, 6) + "M40 55h16M76 55h8M80 51v8",
    solid: rect(88, 34, 48, 42, 6),
    cut: "M106 45v20M118 45l-12 10 12 10",
  },
  meter: { line: rect(22, 46, 116, 18), solid: rect(22, 46, 74, 18) },
  "progress-bar": {
    line: rect(22, 58, 116, 14, 7) + "M22 42h40M120 42h18",
    solid: rect(22, 58, 50, 14, 7),
  },
  alert: {
    line: rect(20, 28, 120, 54) + "M66 48h58M66 62h40",
    solid: "M43 38 57 70H29Z",
    cut: "M43 50v9M43 63v3",
  },
  status: { line: "M60 48h70M60 62h44" + circle(38, 55, 16), solid: circle(38, 55, 8) },
  "error-summary": {
    solid: rect(24, 16, 112, 22),
    line: rect(24, 16, 112, 78) + "M52 52h66M52 66h54M52 80h60M36 52h6M36 66h6M36 80h6",
    cut: "M36 27h52",
  },
  separator: { line: "M30 30h100M30 42h70M30 70h100M30 82h60", solid: rect(20, 53, 120, 5, 0) },
  toast: { dash: overlay, solid: rect(66, 62, 68, 26), cut: "M76 75h34M121 71l8 8M129 71l-8 8" },
  toolbar: {
    line: rect(18, 36, 124, 38) + rect(58, 43, 24, 24) + rect(86, 43, 24, 24) + "M118 43v24",
    solid: rect(26, 43, 24, 24),
    cut: "M33 55h10",
  },
  "split-button": {
    line: rect(30, 38, 100, 34) + "M44 55h40",
    solid: rect(100, 38, 30, 34),
    cut: "m109 52 6 6 6-6",
  },
  "drop-zone": { dash: rect(24, 16, 112, 78, 6), solid: "M80 74 64 56h10V32h12v24h10Z" },
  avatar: {
    line: circle(80, 55, 38),
    solid: circle(80, 44, 13) + "M53 78a28 22 0 0 1 54 0 38 38 0 0 1-54 0Z",
  },
  presence: {
    line: `${circle(42, 40, 11)}M26 80a16 16 0 0 1 32 0Z${circle(80, 40, 11)}M64 80a16 16 0 0 1 32 0Z`,
    solid: `${circle(118, 40, 11)}M102 80a16 16 0 0 1 32 0Z`,
  },
  suggestions: {
    line:
      rect(20, 28, 66, 24, 12) +
      rect(20, 60, 50, 24, 12) +
      rect(76, 60, 64, 24, 12) +
      "M34 40h38M32 72h26M90 72h36",
    solid: rect(92, 28, 48, 24, 12),
    cut: "M104 40h24",
  },
  feedback: {
    line: rect(82, 34, 42, 42) + "M94 49h6v14h-6ZM100 60h12l3-11h-9l1-7-7 8",
    solid: rect(36, 34, 42, 42),
    cut: "M48 47h6v14h-6ZM54 50h12l3 11h-9l1 7-7-8",
  },
  "copy-button": {
    line: "M94 34V18H42v58h16",
    solid: rect(58, 34, 56, 60),
    cut: "M72 52h28M72 64h28M72 76h16",
  },

  // Charts
  "bar-chart": {
    line: "M26 14v82" + rect(26, 20, 60, 14, 0) + rect(26, 60, 74, 14, 0) + rect(26, 80, 42, 14, 0),
    solid: rect(26, 40, 106, 14, 0),
  },
  "column-chart": {
    line:
      "M26 94h108" + rect(34, 62, 16, 32, 0) + rect(60, 44, 16, 50, 0) + rect(112, 52, 16, 42, 0),
    solid: rect(86, 20, 16, 74, 0),
  },
  "line-chart": { line: `${chart}M30 78 54 56 76 66 104 32 132 40`, solid: circle(104, 32, 6) },
  "area-chart": {
    line: `${chart}M26 70 54 48 80 58 108 26 136 36`,
    solid: "M26 94V78L54 58 80 68 108 40 136 50V94Z",
  },
  "pie-chart": { line: circle(76, 58, 38), solid: "M82 52V14A38 38 0 0 1 120 52Z" },
  "candlestick-chart": {
    line: `${chart}M46 26v58M74 20v52M102 34v52M126 18v44${rect(66, 30, 16, 30, 0)}${rect(118, 26, 16, 24, 0)}`,
    solid: rect(38, 38, 16, 34, 0) + rect(94, 46, 16, 28, 0),
  },
  "scatter-chart": {
    line:
      chart +
      circle(46, 74, 5) +
      circle(62, 56, 5) +
      circle(78, 66, 5) +
      circle(118, 28, 5) +
      circle(112, 52, 5),
    solid: circle(92, 42, 8),
  },
  "dumbbell-chart": {
    line: "M26 14v82M46 30h56M60 55h66M40 80h50",
    solid: circle(102, 30, 7) + circle(126, 55, 7) + circle(90, 80, 7),
    hole: circle(46, 30, 7) + circle(60, 55, 7) + circle(40, 80, 7),
  },
  "boxplot-chart": {
    line: `${chart}M52 22v66M44 22h16M44 88h16M106 18v64M98 18h16M98 82h16`,
    solid: rect(40, 40, 24, 32, 0),
    hole: rect(94, 32, 24, 32, 0),
    cut: "M40 56h24",
  },
  "open-to-close-chart": {
    line: `${chart}M50 72 78 34M96 38l28 34`,
    solid: circle(78, 34, 7) + circle(124, 72, 7),
    hole: circle(50, 72, 7) + circle(96, 38, 7),
  },
  "lollipop-chart": {
    line:
      "M26 94h108M42 94V58M68 94V42M94 94V24M120 94V52" +
      circle(42, 52, 7) +
      circle(68, 36, 7) +
      circle(120, 46, 7),
    solid: circle(94, 24, 9),
  },
  "stacked-bar-chart": {
    line:
      "M26 14v82" +
      rect(26, 22, 90, 18, 0) +
      rect(26, 48, 108, 18, 0) +
      rect(26, 74, 70, 18, 0) +
      "M96 22v18M112 48v18M80 74v18",
    solid: rect(26, 22, 40, 18, 0) + rect(26, 48, 56, 18, 0) + rect(26, 74, 28, 18, 0),
  },
  "stacked-column-chart": {
    line:
      "M26 94h108" +
      rect(36, 40, 22, 54, 0) +
      rect(70, 18, 22, 76, 0) +
      rect(104, 32, 22, 62, 0) +
      "M36 54h22M70 36h22M104 46h22",
    solid: rect(36, 70, 22, 24, 0) + rect(70, 56, 22, 38, 0) + rect(104, 66, 22, 28, 0),
  },
  "histogram-chart": {
    line:
      "M22 94h116" +
      rect(28, 74, 21, 20, 0) +
      rect(49, 48, 21, 46, 0) +
      rect(91, 38, 21, 56, 0) +
      rect(112, 68, 21, 26, 0),
    solid: rect(70, 20, 21, 74, 0),
  },
  "heatmap-chart": {
    line: rect(24, 16, 112, 78, 0) + "M24 42h112M24 68h112M52 16v78M80 16v78M108 16v78",
    solid:
      rect(52, 16, 28, 26, 0) +
      rect(80, 42, 28, 26, 0) +
      rect(108, 42, 28, 26, 0) +
      rect(24, 68, 28, 26, 0),
  },
  "sankey-chart": {
    solid:
      rect(24, 16, 8, 44, 0) +
      rect(24, 70, 8, 24, 0) +
      rect(128, 16, 8, 26, 0) +
      rect(128, 54, 8, 40, 0),
    line: "M32 18C80 18 80 18 128 18M32 40C80 40 80 40 128 40M32 44C80 44 80 56 128 56M32 58C80 58 80 72 128 72M32 72c48 0 48 4 96 4M32 92h96",
  },
  "map-chart": {
    line: "M24 26 56 16l22 12 30-10 28 14-6 32-24 6-10 24-28-8-24 6-18-26ZM56 16l4 34 36 4 12-36M60 50l-20 34M96 54l10 16",
    solid: "M56 16l22 12 30-10-12 36-36-4Z",
  },

  // Fields
  "text-area": {
    line: rect(24, 18, 112, 74) + "M38 34h76M38 48h84M38 62h40M128 78l-6 6M128 86l-1 1",
    solid: rect(84, 55, 3, 14, 0),
  },
  composer: {
    line: rect(20, 24, 120, 62, 8) + "M34 42h60",
    solid: rect(106, 58, 24, 18),
    cut: "M118 72V62M114 66l4-4 4 4",
  },
  "character-count": {
    line: rect(24, 18, 112, 52) + "M38 34h76M38 48h50M24 86h44",
    solid: rect(100, 78, 36, 16),
    cut: "M108 86h20",
  },
  "mention-field": {
    line: rect(24, 16, 112, 26) + "M36 29h20" + rect(56, 48, 80, 46) + "M68 84h44",
    solid: circle(68, 29, 7) + rect(62, 54, 68, 16, 2),
    cut: "M70 62h36",
  },
  "code-editor": {
    line:
      rect(20, 16, 120, 78) +
      "M42 16v78M54 32h50M64 46h40M64 60h56M54 76h30M28 32h6M28 46h6M28 60h6M28 76h6",
    solid: rect(20, 16, 22, 78),
    cut: "M28 32h6M28 46h6M28 60h6M28 76h6",
  },
  fieldset: {
    line: "M66 24h72v68H22V24h8" + rect(38, 42, 84, 16) + rect(38, 66, 84, 16),
    solid: rect(36, 20, 26, 8, 2),
  },
  "text-field": {
    line: "M30 30h38" + rect(30, 42, 100, 32) + "M44 58h30",
    solid: rect(80, 49, 3, 18, 0),
  },
  "input-group": {
    line: rect(22, 38, 116, 34) + "M66 55h50",
    solid: rect(22, 38, 34, 34),
    cut: "M39 46v18M45 50h-9v5h7v6h-10",
  },
  "password-field": {
    line: rect(22, 38, 116, 34) + "M108 55c6-8 18-8 24 0-6 8-18 8-24 0Z",
    solid:
      circle(38, 55, 4) +
      circle(52, 55, 4) +
      circle(66, 55, 4) +
      circle(80, 55, 4) +
      circle(120, 55, 3),
  },
  "search-field": {
    line: rect(22, 38, 116, 34, 17) + circle(42, 53, 7) + "M47 58l6 6M66 55h36",
    solid: circle(122, 55, 9),
    cut: "m118 51 8 8M126 51l-8 8",
  },
  checkbox: {
    line: rect(38, 64, 24, 24) + "M74 34h48M74 76h34",
    solid: rect(38, 22, 24, 24),
    cut: "m43 34 5 6 9-12",
  },
  radio: {
    line: circle(50, 34, 13) + circle(50, 76, 13) + "M76 34h46M76 76h34",
    solid: circle(50, 34, 7),
  },
  switch: { solid: rect(48, 36, 64, 38, 19), hole: circle(93, 55, 14) },
  "number-field": {
    line: rect(24, 36, 112, 38) + "M56 36v38M104 36v38M34 55h12M114 55h12M120 49v12",
    solid: "M82 46h-3l-6 4v4l5-3v14h4Z",
  },
  slider: { line: "M22 55h116", solid: rect(22, 52, 66, 6, 3) + circle(88, 55, 13) },
  output: {
    line: "M28 38h26M41 25v26M66 38h26" + rect(28, 64, 104, 28),
    solid: rect(108, 32, 20, 4, 0) + rect(108, 40, 20, 4, 0) + rect(40, 74, 52, 8, 0),
  },
  "pin-input": {
    line: rect(18, 36, 28, 38) + rect(50, 36, 28, 38) + rect(114, 36, 28, 38),
    solid: circle(32, 55, 4) + circle(64, 55, 4) + rect(82, 36, 28, 38),
    cut: "M96 46v18",
  },
  "range-slider": {
    line: "M22 55h116",
    solid: rect(52, 52, 56, 6, 0) + circle(52, 55, 12) + circle(108, 55, 12),
  },
  "color-field": {
    line: rect(22, 38, 116, 34) + "M72 49l-3 12M80 49l-3 12M66 53h16M65 58h16M92 55h30",
    solid: rect(28, 44, 24, 22, 2),
  },
  "date-field": {
    line: rect(20, 38, 120, 34) + "M58 64l8-18M96 64l8-18M112 55h18",
    solid: rect(28, 45, 28, 20, 2),
    cut: "M35 55h14",
    dash: "M72 55h18",
  },
  "tag-picker": {
    line: rect(20, 18, 120, 32) + rect(20, 56, 90, 38) + "M32 82h50M104 26v16",
    solid: rect(28, 25, 32, 18, 9) + rect(64, 25, 32, 18, 9) + rect(26, 62, 78, 13, 2),
    cut: "M36 34h16M72 34h16M34 68h40",
  },
  "color-swatch-picker": {
    line:
      rect(30, 18, 28, 32) +
      rect(66, 18, 28, 32) +
      rect(102, 18, 28, 32) +
      rect(30, 60, 28, 32) +
      rect(102, 60, 28, 32) +
      rect(61, 55, 38, 42, 6),
    solid: rect(66, 60, 28, 32),
  },
  editable: {
    line: "M28 70h74M36 50h40",
    solid: "m92 58 30-32 10 9-30 32-14 5Z",
    dash: rect(20, 34, 90, 46),
  },
  rating: { solid: star(36) + star(66) + star(96), line: star(126) },

  // Navigation
  accordion: {
    line:
      rect(24, 16, 112, 78) +
      "M24 62h112M24 78h112M36 44h72M36 53h50M36 70h36M36 86h44M120 68l4 4 4-4M120 84l4 4 4-4",
    solid: rect(24, 16, 112, 18),
    cut: "M36 25h40M120 27l4-4 4 4",
  },
  disclosure: {
    line: rect(24, 46, 112, 46) + "M38 62h80M38 76h56M58 28h52",
    solid: "M28 22h18l-9 14Z",
  },
  reasoning: {
    line: "M34 46v44M48 54h80M48 68h64M48 82h72M54 28h48",
    solid: circle(34, 28, 10),
    cut: "M34 22v6l4 3",
  },
  tabs: {
    line: rect(22, 40, 116, 52) + "M64 40V22h34v18M98 22h34v18M36 58h72M36 74h50",
    solid: "M22 40V22h42v18Z",
    cut: "M33 31h20",
  },
  breadcrumbs: {
    line: "M20 55h26M66 55h22M53 48l6 7-6 7M95 48l6 7-6 7",
    solid: rect(108, 44, 34, 22),
    cut: "M116 55h18",
  },
  "list-box": {
    line: rect(34, 14, 92, 82) + "M46 28h46M46 66h50M46 82h38",
    solid: rect(39, 38, 82, 17, 2),
    cut: "M47 47h42M106 46l4 4 6-8",
  },
  menu: {
    solid: rect(28, 14, 46, 18),
    line: rect(28, 38, 76, 58) + "M38 52h40M38 82h46M28 68h76",
    cut: "M38 23h16M62 21l3 3 3-3",
  },
  "tag-group": {
    line:
      rect(24, 58, 60, 24, 12) +
      rect(82, 28, 54, 24, 12) +
      "M38 70h22M96 40h26M68 66l8 8M76 66l-8 8",
    solid: rect(24, 28, 52, 24, 12),
    cut: "M36 40h14M60 36l8 8M68 36l-8 8",
  },
  resizer: {
    line: rect(20, 18, 48, 74) + rect(92, 18, 48, 74) + "M32 34h24M32 48h18M104 34h24M104 48h16",
    solid: rect(76, 18, 8, 74),
    cut: "M80 48v14",
  },
  connect: {
    line: rect(20, 18, 46, 34) + rect(94, 58, 46, 34) + "M66 35c24 0 4 40 28 40M30 30h20M106 70h20",
    solid: circle(66, 35, 6) + circle(94, 75, 6),
  },
  "floating-panel": {
    dash: overlay,
    line: rect(48, 34, 76, 52) + "M60 60h48M60 72h30M118 78l-6 6",
    solid: rect(48, 34, 76, 14),
    cut: "M60 41h22M114 41h4",
  },
  "animation-viewer": {
    line: review + "M44 90h94M80 24l22 11v24L80 70 58 59V35ZM58 35l22 11 22-11M80 46v24",
    solid: "M22 84v12l12-6Z" + circle(84, 90, 5),
  },
  "audio-review": {
    line: "M24 48v14M34 38v34M44 28v54M54 42v26M64 34v42M86 30v50M96 40v30M106 26v58M116 44v22M126 36v38M136 48v14",
    solid: rect(73, 14, 4, 82, 0) + circle(75, 16, 7),
  },
  "image-review": {
    line: review + "M22 70l34-32 26 26 16-14 40 30M30 92h70" + circle(112, 32, 8),
    solid: circle(56, 38, 9),
    cut: "M56 34v8M52 38h8",
  },
  map: {
    line: rect(20, 16, 120, 78) + "M20 70l44-20 30 14 46-26M52 16l12 34-16 44M94 64l10 30",
    solid: "M96 24a13 13 0 0 1 13 13c0 10-13 22-13 22S83 47 83 37a13 13 0 0 1 13-13Z",
    hole: circle(96, 37, 4),
  },
  "model-review": {
    line: "M80 12l40 20v44L80 98 40 76V32ZM40 32l40 20 40-20M80 52v46",
    solid: circle(102, 64, 8),
    cut: "M102 60v8M98 64h8",
  },
  inventory: {
    solid: rect(24, 18, 34, 34),
    line: rect(64, 18, 34, 34) + rect(104, 18, 34, 74) + rect(24, 58, 74, 34),
  },
  "grid-list": {
    line:
      rect(22, 16, 116, 78) +
      "M22 42h116M22 68h116M62 29h50M62 81h40M32 26h8M32 32h8M32 78h8M32 84h8",
    solid: rect(22, 42, 116, 26, 0),
    cut: "M32 52h8M32 58h8M62 55h58",
  },
  "description-list": {
    solid: rect(24, 24, 32, 7, 0) + rect(24, 52, 40, 7, 0) + rect(24, 80, 26, 7, 0),
    line: "M78 28h58M78 56h46M78 84h54M24 41h112M24 69h112",
  },
  table: {
    line: rect(20, 18, 120, 74) + "M20 54h120M20 73h120M60 18v74M100 18v74",
    solid: rect(20, 18, 120, 18),
    cut: "M30 27h18M70 27h18M110 27h18",
  },
  comparison: {
    line:
      "M20 40h120M20 66h120M20 92h120M28 53h20M28 79h26" +
      rect(106, 18, 34, 74) +
      "M116 53h14M116 79h14",
    solid: rect(66, 18, 34, 74),
    cut: "M75 53l5 6 10-12M75 79l5 6 10-12M74 30h18",
  },
  "tree-grid": {
    line:
      rect(20, 16, 120, 78) +
      "M90 16v78M20 35h120M20 54h120M20 74h120M52 64h28M52 84h22M102 45h26M102 64h20M102 84h26",
    solid: rect(20, 16, 120, 19) + "M28 41h10l-5 8Z",
    cut: "M30 26h36M102 26h20",
    dash: "M44 45h30",
  },
  "skip-link": {
    line: "M24 82h112M24 94h70M80 34c30 0 40 14 40 34M112 60l8 10 8-10",
    solid: rect(24, 20, 58, 26),
    cut: "M34 33h38",
  },
  "context-menu": {
    dash: overlay,
    line: rect(66, 36, 62, 52) + "M76 66h36M76 78h28",
    solid: rect(66, 36, 62, 18) + "M48 22l22 16-10 2 5 10-6 3-5-10-6 6Z",
    cut: "M80 45h32",
  },
  menubar: {
    line:
      rect(18, 18, 124, 22) +
      "M66 29h18M98 29h22" +
      rect(24, 44, 64, 50) +
      "M34 58h38M34 70h44M34 82h28",
    solid: rect(24, 18, 32, 22, 0),
    cut: "M32 29h16",
  },
  tree: {
    line: "M38 32v52h20M38 58h20" + rect(58, 50, 66, 16) + rect(58, 76, 52, 16),
    solid: rect(28, 16, 56, 16),
  },
  carousel: {
    line: "M34 24H18v56h16M126 24h16v56h-16M54 68l20-20 14 12 10-8 12 14" + rect(42, 16, 76, 66),
    solid: circle(80, 94, 4) + circle(94, 32, 6),
    hole: circle(64, 94, 4) + circle(96, 94, 4),
  },
  feed: {
    line: rect(30, 12, 100, 38) + rect(30, 58, 100, 38) + "M64 24h54M64 36h36M64 70h54M64 82h30",
    solid: circle(47, 31, 9),
    hole: circle(47, 77, 9),
  },
  messages: {
    solid: rect(62, 16, 76, 26, 6),
    line: rect(22, 52, 92, 42, 6) + "M34 66h66M34 80h42",
    cut: "M74 29h52",
  },
  "messages-viewport": {
    line: rect(26, 12, 108, 86, 6) + "M42 28h60M42 42h40M124 22v30",
    solid: circle(80, 76, 13),
    cut: "M80 69v14M74 77l6 6 6-6",
  },
  citation: {
    line: "M24 30h84M24 46h112M24 62h40",
    solid: rect(114, 20, 22, 18),
    cut: "M125 24v10M122 26l3-2",
    dash: rect(24, 74, 112, 20),
  },
  message: {
    line: "M26 36h108v46H60L46 96V82H26ZM42 52h76M42 66h48",
    solid: rect(26, 18, 40, 9, 2) + rect(74, 20, 18, 5, 0),
  },
  "tool-call": {
    line: rect(20, 16, 120, 78, 6) + "M34 32h56M34 48l7 6-7 6M48 60h22" + rect(64, 72, 28, 14, 3),
    solid: rect(100, 72, 28, 14, 3),
    cut: "M109 79l4 4 7-8",
  },
  run: {
    line: circle(38, 55, 9) + circle(38, 84, 9) + "M38 35v11M38 64v11M60 26h72M60 55h50M60 84h62",
    solid: circle(38, 26, 9) + circle(38, 55, 3),
    cut: "M34 26l3 3 5-6",
  },
  "text-review": {
    line: "M22 28h116M22 52h26M118 52h20M22 72h116M22 90h70",
    solid: rect(52, 42, 62, 20, 2),
    cut: "M60 52h46",
  },
  "edit-review": {
    line: "M22 24h116M28 50h36M22 78h64M108 80l8 8 16-18",
    dash: rect(22, 40, 48, 20, 2),
    solid: rect(76, 40, 62, 20, 2),
    cut: "M84 50h46",
  },
  discussion: {
    line: rect(20, 14, 94, 36, 6) + "M32 27h56M32 38h34M32 50v30h14",
    solid: rect(46, 62, 94, 36, 6),
    cut: "M58 75h60M58 86h36",
  },
  "live-cursors": {
    line: "M22 22h116M22 40h54M22 92h116M36 54l24 9-10 4-4 10Z",
    solid: `M92 38l28 11-12 4-4 12Z${rect(106, 66, 32, 15, 3)}`,
    cut: "M113 74h18",
  },
  "busy-region": {
    dash: rect(22, 16, 116, 78, 6),
    line: "M80 33a22 22 0 1 0 22 22",
    solid: circle(102, 52, 5),
  },
  pagination: {
    line:
      rect(18, 42, 26, 26) +
      rect(82, 42, 26, 26) +
      rect(116, 42, 26, 26) +
      "M34 49l-6 6 6 6M126 49l6 6-6 6M92 55h6",
    solid: rect(50, 42, 26, 26),
    cut: "M63 49v12",
  },
  timeline: {
    line: "M42 14v82M62 26h66M62 38h36M62 78h58M62 90h30",
    solid: circle(42, 28, 8),
    hole: circle(42, 80, 8),
  },
  "video-review": {
    line: review + "M22 91h116",
    solid: "M70 32v30l26-15Z" + rect(58, 84, 5, 14, 0) + circle(104, 91, 5),
  },
  "navigation-menu": {
    line:
      "M66 27h18M98 27h20" +
      rect(20, 42, 120, 52) +
      "M32 58h34M32 70h28M32 82h34M88 58h36M88 70h26M88 82h36",
    solid: rect(20, 16, 36, 22),
    cut: "M28 27h12M46 25l3 3 3-3",
  },
  steps: {
    line: "M32 55h96",
    solid: circle(32, 55, 12) + circle(80, 55, 12),
    hole: circle(128, 55, 12),
    cut: "m26 55 4 5 8-9M80 49v12",
  },

  // Pickers and overlays
  select: {
    line:
      rect(34, 12, 92, 22) +
      "M44 23h34M110 21l4 4 4-4" +
      rect(34, 40, 92, 56) +
      "M46 53h36M46 85h40",
    solid: rect(39, 61, 82, 15, 2),
    cut: "M47 69h34M106 68l4 4 6-8",
  },
  combobox: {
    line:
      rect(34, 12, 92, 22) +
      "M44 23h20M71 17v12M110 21l4 4 4-4" +
      rect(34, 40, 92, 56) +
      "M46 73h44M46 87h36",
    solid: rect(39, 45, 82, 17, 2),
    cut: "M47 53h40",
  },
  autocomplete: {
    line:
      circle(48, 25, 7) +
      "M53 30l6 6M70 26h36" +
      rect(30, 12, 100, 30, 15) +
      rect(30, 50, 100, 46) +
      "M42 82h48",
    solid: rect(36, 56, 88, 16, 2),
    cut: "M44 64h24M76 64h30",
  },
  modal: { solid: rect(18, 12, 124, 86), hole: rect(42, 30, 76, 50), line: "M54 44h40M54 56h52" },
  dialog: { line: rect(24, 14, 112, 82), solid: rect(48, 32, 64, 46), cut: "M58 46h38M58 60h24" },
  "alert-dialog": {
    line: rect(24, 14, 112, 82) + "M66 34h52M66 46h36" + rect(66, 66, 26, 16),
    solid: "M46 30 58 54H34Z" + rect(98, 66, 26, 16),
    cut: "M46 39v7M46 49v2M104 74h14",
  },
  popover: {
    solid: rect(58, 76, 44, 18),
    line: rect(28, 14, 104, 46) + "M42 30h70M42 44h44",
    hole: "M71 60h18l-9 10Z",
    cut: "M68 85h24",
  },
  tour: {
    line: rect(20, 16, 40, 34) + "M84 60h40M84 72h28" + rect(72, 48, 66, 46),
    solid: rect(26, 22, 28, 22, 2) + circle(114, 84, 3) + circle(124, 84, 3) + "M60 50l16 4-4 8Z",
  },
  tooltip: {
    line: rect(56, 68, 48, 24) + "M68 80h24",
    solid: rect(34, 20, 92, 28) + "M72 48h16l-8 10Z",
    cut: "M48 34h64",
  },
  calendar: {
    line: `${month}M46 50h10M75 50h10M104 50h10M46 66h10M104 66h10M46 82h10M75 82h10`,
    solid: rect(70, 58, 20, 16, 2),
  },
  "color-picker": {
    line: rect(24, 14, 78, 60) + "M24 88h112" + circle(74, 34, 7),
    solid: "M24 74V36L78 74Z" + circle(66, 88, 8) + rect(112, 14, 24, 60),
  },
  "date-picker": {
    line:
      rect(24, 12, 112, 22) +
      "M34 23h34" +
      rect(24, 42, 80, 54) +
      "M34 56h10M59 56h10M34 70h10M84 70h10M34 84h10M59 84h10",
    solid: rect(114, 12, 22, 22) + rect(54, 62, 20, 15, 2),
    cut: "M120 20h10v8h-10Z",
  },
  "week-picker": {
    line: `${month}M46 48h68M46 86h68`,
    solid: rect(34, 57, 92, 18, 0),
    cut: "M46 66h8M61 66h8M76 66h8M91 66h8M106 66h8",
  },
  "month-picker": {
    line:
      rect(30, 14, 100, 82) +
      "M30 32h100M64 23h32M44 46h16M100 46h16M44 64h16M72 64h16M100 64h16M44 82h16M72 82h16M100 82h16",
    solid: rect(66, 38, 28, 16, 2),
    cut: "M73 46h14",
  },
  "year-picker": {
    line:
      rect(30, 14, 100, 82) +
      "M30 32h100M42 23l-4 0M118 23h4M42 50h20M42 78h20M98 50h20M98 78h20M72 50h16",
    solid: rect(64, 64, 32, 28, 2),
    cut: "M72 78h16",
  },
  "time-picker": {
    line: circle(80, 55, 40) + "M80 20v5M80 85v5M45 55h5M110 55h5",
    solid: rect(78, 30, 5, 28, 0) + "M79 53h23v5H79Z" + circle(80, 55, 5),
  },
  "range-calendar": {
    line: `${month}M46 48h10M104 86h10M46 86h10M75 86h10`,
    solid: rect(46, 58, 80, 16, 0) + rect(75, 40, 51, 14, 0) + rect(34, 58, 14, 16, 0),
    hole: rect(76, 41, 14, 12, 2) + rect(100, 60, 14, 12, 2),
  },
  "date-range-picker": {
    line:
      rect(18, 12, 56, 22) +
      rect(86, 12, 56, 22) +
      "M28 23h26M96 23h26M76 23h8" +
      rect(18, 42, 124, 54) +
      "M80 42v54M30 56h10M54 56h10M92 84h10M116 84h12",
    solid: rect(48, 64, 64, 14, 0),
    hole: rect(42, 62, 16, 18, 2) + rect(102, 62, 16, 18, 2),
  },
  preview: {
    line: "M24 88h28M100 88h36" + rect(40, 12, 80, 56) + "M50 56h44M54 97h44",
    solid: rect(46, 18, 68, 26, 2) + rect(56, 85, 40, 6, 0),
  },
  drawer: {
    line: rect(20, 14, 120, 82) + "M32 32h34M32 46h28",
    solid: rect(84, 14, 56, 82),
    cut: "M96 32h32M96 46h24M96 60h30",
  },
};

function star(x: number) {
  return `M${x} 40l4.4 10 10.6 1-8 7.4 2.4 10.6L${x} 63.4l-9.4 5.6 2.4-10.6-8-7.400 10.600-1Z`;
}
