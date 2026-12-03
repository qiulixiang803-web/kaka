// 所有内置插画都用代码生成的 SVG，不依赖外部图片

export const svgUrl = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

// ---------- 纸张（1080×1920） ----------
export type PaperId = "grid" | "dot" | "lined" | "kraft" | "cream" | "washi";
export const PAPERS: { id: PaperId; name: string; base: string }[] = [
  { id: "grid", name: "方格纸", base: "#FFFDF8" },
  { id: "dot", name: "点阵纸", base: "#FFFCF5" },
  { id: "lined", name: "横线本", base: "#FFFDF6" },
  { id: "kraft", name: "牛皮纸", base: "#D9B98C" },
  { id: "cream", name: "奶油素纸", base: "#FFF6E6" },
  { id: "washi", name: "和纸纹理", base: "#F7F1E6" },
];

function rand(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function paperSvg(id: string, w = 1080, h = 1920): string {
  const p = PAPERS.find((x) => x.id === id) ?? PAPERS[4];
  let body = "";
  if (id === "grid") {
    let lines = "";
    for (let x = 0; x <= w; x += 54) lines += `M${x} 0V${h}`;
    for (let y = 0; y <= h; y += 54) lines += `M0 ${y}H${w}`;
    body = `<path d="${lines}" stroke="#E9DCCB" stroke-width="2"/>`;
  } else if (id === "dot") {
    body = `<defs><pattern id="d" width="48" height="48" patternUnits="userSpaceOnUse"><circle cx="24" cy="24" r="3" fill="#E2D2BE"/></pattern></defs><rect width="${w}" height="${h}" fill="url(#d)"/>`;
  } else if (id === "lined") {
    let lines = "";
    for (let y = 180; y <= h; y += 72) lines += `M0 ${y}H${w}`;
    body = `<path d="${lines}" stroke="#D8E4EC" stroke-width="3"/><path d="M120 0V${h}" stroke="#F4B5A8" stroke-width="3"/>`;
  } else if (id === "kraft") {
    const r = rand(7);
    let dots = "";
    for (let i = 0; i < 900; i++) dots += `<circle cx="${(r() * w) | 0}" cy="${(r() * h) | 0}" r="${(r() * 3 + 1).toFixed(1)}" fill="${r() > 0.5 ? "#C9A574" : "#E6CBA2"}" opacity=".7"/>`;
    body = dots;
  } else if (id === "cream") {
    const r = rand(3);
    let dots = "";
    for (let i = 0; i < 400; i++) dots += `<circle cx="${(r() * w) | 0}" cy="${(r() * h) | 0}" r="${(r() * 2 + 0.5).toFixed(1)}" fill="#EBDDC6" opacity=".6"/>`;
    body = dots;
  } else if (id === "washi") {
    const r = rand(11);
    let fibers = "";
    for (let i = 0; i < 260; i++) {
      const x = r() * w, y = r() * h, l = 30 + r() * 90, a = r() * Math.PI;
      fibers += `M${x.toFixed(0)} ${y.toFixed(0)}q${(Math.cos(a) * l * 0.5).toFixed(0)} ${(r() * 20 - 10).toFixed(0)} ${(Math.cos(a) * l).toFixed(0)} ${(Math.sin(a) * l).toFixed(0)}`;
    }
    body = `<path d="${fibers}" stroke="#E3D6C1" stroke-width="2" fill="none" opacity=".8"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="${p.base}"/>${body}</svg>`;
}

export const COLOR_SWATCHES = [
  "#FFF9F2", "#FFFFFF", "#FDE8E4", "#F2705B", "#FFE9B8", "#FFD37E",
  "#E3F0E6", "#8FBF9F", "#ECE6F8", "#B9A7E0", "#E4EEF6", "#2F2A26",
];

// ---------- 胶带（400×90） ----------
export const TAPES: { id: string; name: string; svg: string }[] = (() => {
  const W = 400, H = 90;
  const edge = `M0 0 L${W} 0 L${W - 8} 15 L${W} 30 L${W - 8} 45 L${W} 60 L${W - 8} 75 L${W} 90 L0 90 L8 75 L0 60 L8 45 L0 30 L8 15Z`;
  const mk = (base: string, pattern: string) =>
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs><clipPath id="c"><path d="${edge}"/></clipPath></defs><g clip-path="url(#c)" opacity=".82"><rect width="${W}" height="${H}" fill="${base}"/>${pattern}</g></svg>`;
  const stripes = (c: string) => Array.from({ length: 20 }, (_, i) => `<path d="M${i * 30 - 40} 90 L${i * 30 + 20} 0 L${i * 30 + 35} 0 L${i * 30 - 25} 90Z" fill="${c}"/>`).join("");
  const dots = (c: string) => Array.from({ length: 26 }, (_, i) => `<circle cx="${(i % 13) * 32 + 12 + (i > 12 ? 16 : 0)}" cy="${i > 12 ? 62 : 28}" r="7" fill="${c}"/>`).join("");
  const grid = (c: string) => Array.from({ length: 14 }, (_, i) => `<path d="M${i * 30} 0V90" stroke="${c}" stroke-width="3"/>`).join("") + `<path d="M0 30H400M0 60H400" stroke="${c}" stroke-width="3"/>`;
  const hearts = (c: string) => Array.from({ length: 8 }, (_, i) => `<path transform="translate(${i * 50 + 14} 28)" d="M14 30 C-6 16 4 0 14 10 C24 0 34 16 14 30Z" fill="${c}"/>`).join("");
  const stars = (c: string) => Array.from({ length: 8 }, (_, i) => `<path transform="translate(${i * 50 + 10} 24)" d="M15 0 L19 11 L30 11 L21 18 L25 30 L15 22 L5 30 L9 18 L0 11 L11 11Z" fill="${c}"/>`).join("");
  return [
    { id: "tomato-stripe", name: "番茄条纹", svg: mk("#FDE1DA", stripes("#F2705B")) },
    { id: "matcha-dot", name: "抹茶波点", svg: mk("#E3F0E6", dots("#8FBF9F")) },
    { id: "butter", name: "黄油纯色", svg: mk("#FFD37E", "") },
    { id: "taro-grid", name: "芋泥格子", svg: mk("#ECE6F8", grid("#B9A7E0")) },
    { id: "heart", name: "爱心", svg: mk("#FFF1EC", hearts("#F2A08F")) },
    { id: "star", name: "星星", svg: mk("#2F2A26", stars("#FFD37E")) },
    { id: "kraft", name: "牛皮", svg: mk("#D9B98C", stripes("#C9A574")) },
    { id: "clear", name: "透明", svg: mk("#FFFFFF", "") },
  ];
})();

// ---------- 装饰贴（200×200） ----------
const D = (inner: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200">${inner}</svg>`;
const ink = `stroke="#2F2A26" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"`;
export const DECOS: { id: string; name: string; svg: string }[] = [
  { id: "star", name: "星星", svg: D(`<path d="M100 20 L122 76 L182 78 L135 116 L152 176 L100 142 L48 176 L65 116 L18 78 L78 76Z" fill="#FFD37E" ${ink}/>`) },
  { id: "heart", name: "爱心", svg: D(`<path d="M100 172 C20 120 30 40 100 70 C170 40 180 120 100 172Z" fill="#F2705B" ${ink}/>`) },
  { id: "bubble", name: "对话框", svg: D(`<path d="M30 40 H170 Q185 40 185 55 V125 Q185 140 170 140 H90 L55 175 L62 140 H30 Q15 140 15 125 V55 Q15 40 30 40Z" fill="#fff" ${ink}/>`) },
  { id: "arrow", name: "手绘箭头", svg: D(`<path d="M25 150 Q60 40 160 60 M135 35 L165 60 L132 85" fill="none" ${ink} stroke-width="7"/>`) },
  { id: "stamp", name: "日期章", svg: D(`<circle cx="100" cy="100" r="80" fill="none" stroke="#F2705B" stroke-width="8"/><circle cx="100" cy="100" r="64" fill="none" stroke="#F2705B" stroke-width="3"/><text x="100" y="94" text-anchor="middle" font-size="30" font-weight="700" fill="#F2705B" font-family="sans-serif">KAKA</text><text x="100" y="128" text-anchor="middle" font-size="22" fill="#F2705B" font-family="sans-serif">好好吃饭</text>`) },
  { id: "sparkle", name: "闪闪", svg: D(`<path d="M100 20 Q108 92 180 100 Q108 108 100 180 Q92 108 20 100 Q92 92 100 20Z" fill="#B9A7E0" ${ink}/>`) },
  { id: "sun", name: "太阳", svg: D(`<circle cx="100" cy="100" r="42" fill="#FFD37E" ${ink}/>${Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4; return `<path d="M${100 + Math.cos(a) * 58} ${100 + Math.sin(a) * 58} L${100 + Math.cos(a) * 82} ${100 + Math.sin(a) * 82}" ${ink}/>`; }).join("")}`) },
  { id: "cloud", name: "云朵", svg: D(`<path d="M50 140 Q15 140 20 110 Q25 80 60 85 Q70 45 110 50 Q150 50 155 90 Q190 90 185 120 Q180 140 150 140Z" fill="#E4EEF6" ${ink}/>`) },
  { id: "flower", name: "小花", svg: D(`${[0, 72, 144, 216, 288].map((r) => `<ellipse cx="100" cy="58" rx="26" ry="38" transform="rotate(${r} 100 100)" fill="#FDE1DA" ${ink}/>`).join("")}<circle cx="100" cy="100" r="22" fill="#FFD37E" ${ink}/>`) },
  { id: "leaf", name: "叶子", svg: D(`<path d="M40 160 Q30 50 160 40 Q170 160 40 160Z" fill="#8FBF9F" ${ink}/><path d="M40 160 Q90 100 140 60" fill="none" ${ink}/>`) },
  { id: "chopsticks", name: "筷子", svg: D(`<path d="M40 180 L150 20 M70 185 L170 30" ${ink} stroke-width="10"/>`) },
  { id: "smile", name: "笑脸", svg: D(`<circle cx="100" cy="100" r="70" fill="#FFD37E" ${ink}/><circle cx="76" cy="88" r="7" fill="#2F2A26"/><circle cx="124" cy="88" r="7" fill="#2F2A26"/><path d="M70 118 Q100 148 130 118" fill="none" ${ink}/>`) },
  { id: "music", name: "音符", svg: D(`<path d="M80 150 V50 L160 35 V130" fill="none" ${ink} stroke-width="7"/><ellipse cx="62" cy="152" rx="22" ry="16" fill="#2F2A26"/><ellipse cx="142" cy="132" rx="22" ry="16" fill="#2F2A26"/>`) },
  { id: "wave", name: "波浪线", svg: D(`<path d="M15 100 Q40 70 65 100 T115 100 T165 100 T190 100" fill="none" stroke="#F2705B" stroke-width="8" stroke-linecap="round"/>`) },
  { id: "circle", name: "圈圈", svg: D(`<path d="M100 25 C170 25 185 90 170 130 C150 180 50 185 28 130 C10 80 45 30 115 35" fill="none" stroke="#F2705B" stroke-width="6" stroke-linecap="round"/>`) },
  { id: "yum", name: "好吃", svg: D(`<rect x="20" y="60" width="160" height="80" rx="40" fill="#F2705B" ${ink}/><text x="100" y="114" text-anchor="middle" font-size="40" font-weight="700" fill="#fff" font-family="sans-serif">好吃!</text>`) },
  { id: "moon", name: "月亮", svg: D(`<path d="M130 30 A75 75 0 1 0 170 140 A60 60 0 1 1 130 30Z" fill="#FFD37E" ${ink}/>`) },
  { id: "cup", name: "热饮", svg: D(`<path d="M45 80 H145 V140 Q145 175 110 175 H80 Q45 175 45 140Z" fill="#fff" ${ink}/><path d="M145 95 Q180 100 145 135" fill="none" ${ink}/><path d="M75 60 Q65 45 78 30 M100 60 Q90 45 103 30 M125 60 Q115 45 128 30" fill="none" ${ink}/>`) },
];

// ---------- 便签颜色 ----------
export const NOTE_COLORS = ["#FFF1A8", "#FDE1DA", "#E3F0E6", "#ECE6F8", "#E4EEF6"];

// ---------- 头像（8 个） ----------
const AV_COLORS = ["#F2705B", "#8FBF9F", "#FFD37E", "#B9A7E0", "#F2A08F", "#7FB2D9", "#E8A062", "#A9D18E"];
const AV_FACES = ["🍙", "🍑", "🍋", "🍡", "🥟", "🍵", "🍞", "🥑"];
export function avatarSvg(i: number): string {
  const c = AV_COLORS[i % 8];
  const ears = i % 2 === 0
    ? `<circle cx="34" cy="32" r="14" fill="${c}"/><circle cx="86" cy="32" r="14" fill="${c}"/>`
    : `<path d="M28 44 L36 14 L52 36Z M92 44 L84 14 L68 36Z" fill="${c}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" rx="60" fill="#FFF3E6"/>${ears}<circle cx="60" cy="66" r="38" fill="${c}"/><circle cx="47" cy="62" r="4.5" fill="#2F2A26"/><circle cx="73" cy="62" r="4.5" fill="#2F2A26"/><ellipse cx="40" cy="74" rx="7" ry="4" fill="#fff" opacity=".45"/><ellipse cx="80" cy="74" rx="7" ry="4" fill="#fff" opacity=".45"/><path d="M53 76 Q60 ${i % 3 === 0 ? 84 : 80} 67 76" stroke="#2F2A26" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`;
}
export const AVATAR_COUNT = 8;
export const avatarFace = (i: number) => AV_FACES[i % 8];

// ---------- 表情包（3 套 × 6） ----------
function meme(color: string, eyes: string, mouth: string, extra = "", text = "") {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><circle cx="80" cy="76" r="56" fill="${color}" stroke="#2F2A26" stroke-width="4"/>${eyes}${mouth}${extra}${text ? `<text x="80" y="152" text-anchor="middle" font-size="20" font-weight="700" fill="#2F2A26" font-family="sans-serif">${text}</text>` : ""}</svg>`;
}
const eyesDot = `<circle cx="60" cy="70" r="6" fill="#2F2A26"/><circle cx="100" cy="70" r="6" fill="#2F2A26"/>`;
const eyesHappy = `<path d="M50 72 Q60 60 70 72 M90 72 Q100 60 110 72" stroke="#2F2A26" stroke-width="5" fill="none" stroke-linecap="round"/>`;
const eyesFlat = `<path d="M50 70 H70 M90 70 H110" stroke="#2F2A26" stroke-width="5" stroke-linecap="round"/>`;
const eyesSoft = `<path d="M50 70 Q60 76 70 70 M90 70 Q100 76 110 70" stroke="#2F2A26" stroke-width="4" fill="none" stroke-linecap="round"/>`;
const mSmile = `<path d="M62 92 Q80 110 98 92" stroke="#2F2A26" stroke-width="5" fill="none" stroke-linecap="round"/>`;
const mOpen = `<path d="M64 90 Q80 118 96 90Z" fill="#F2705B" stroke="#2F2A26" stroke-width="4"/>`;
const mFlat = `<path d="M66 96 H94" stroke="#2F2A26" stroke-width="5" stroke-linecap="round"/>`;
const mSmirk = `<path d="M66 96 Q86 100 98 88" stroke="#2F2A26" stroke-width="5" fill="none" stroke-linecap="round"/>`;
const blush = `<ellipse cx="48" cy="88" rx="9" ry="5" fill="#F2A08F"/><ellipse cx="112" cy="88" rx="9" ry="5" fill="#F2A08F"/>`;
const sweat = `<path d="M120 40 Q128 54 120 60 Q112 54 120 40Z" fill="#7FB2D9"/>`;
const heart = `<path d="M130 30 C120 22 112 34 130 46 C148 34 140 22 130 30Z" fill="#F2705B"/>`;

export const MEMES: Record<string, { id: string; svg: string }[]> = {
  nuomi: [
    { id: "n-yay", svg: meme("#FFF6E3", eyesHappy, mOpen, blush, "干饭!") },
    { id: "n-love", svg: meme("#FFF6E3", eyesHappy, mSmile, blush + heart, "爱你") },
    { id: "n-hug", svg: meme("#FFF6E3", eyesSoft, mSmile, blush, "抱抱") },
    { id: "n-wow", svg: meme("#FFF6E3", eyesDot, mOpen, blush, "哇!") },
    { id: "n-eat", svg: meme("#FFF6E3", eyesHappy, mOpen, `<path d="M118 100 L140 70 M128 104 L146 78" stroke="#2F2A26" stroke-width="4"/>`, "开吃") },
    { id: "n-good", svg: meme("#FFF6E3", eyesHappy, mSmile, `<path d="M124 96 l8 -24 l6 0 l0 24z" fill="#FFD37E" stroke="#2F2A26" stroke-width="3"/>`, "超棒") },
  ],
  ayan: [
    { id: "a-hmm", svg: meme("#E4EEF6", eyesFlat, mFlat, "", "行吧") },
    { id: "a-smirk", svg: meme("#E4EEF6", eyesFlat, mSmirk, "", "还不错") },
    { id: "a-sigh", svg: meme("#E4EEF6", eyesFlat, mFlat, sweat, "唉") },
    { id: "a-ok", svg: meme("#E4EEF6", eyesDot, mSmirk, blush, "勉强夸") },
    { id: "a-eye", svg: meme("#E4EEF6", `<path d="M50 70 H70" stroke="#2F2A26" stroke-width="5" stroke-linecap="round"/><circle cx="100" cy="70" r="6" fill="#2F2A26"/>`, mSmirk, "", "看你") },
    { id: "a-fine", svg: meme("#E4EEF6", eyesHappy, mSmirk, blush, "算你行") },
  ],
  shenxu: [
    { id: "s-calm", svg: meme("#E3F0E6", eyesSoft, mSmile, "", "慢慢来") },
    { id: "s-hug", svg: meme("#E3F0E6", eyesSoft, mSmile, blush, "在呢") },
    { id: "s-tea", svg: meme("#E3F0E6", eyesSoft, mSmile, `<path d="M116 96 h22 v14 q0 10 -11 10 q-11 0 -11 -10z" fill="#fff" stroke="#2F2A26" stroke-width="3"/>`, "喝口热的") },
    { id: "s-moon", svg: meme("#E3F0E6", eyesSoft, mFlat, `<path d="M132 26 A16 16 0 1 0 146 46 A12 12 0 1 1 132 26Z" fill="#FFD37E"/>`, "早点睡") },
    { id: "s-nod", svg: meme("#E3F0E6", eyesHappy, mSmile, "", "嗯嗯") },
    { id: "s-leaf", svg: meme("#E3F0E6", eyesSoft, mSmile, `<path d="M118 40 Q128 20 146 26 Q140 46 118 40Z" fill="#8FBF9F"/>`, "挺好的") },
  ],
};
