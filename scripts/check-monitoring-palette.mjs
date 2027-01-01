import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const palettePath = "public/monitoring-palette.css";
const previewPath = "public/sidebar-preview.html";
const palette = readFileSync(palettePath, "utf8");
const colorLiteral =
  /#[\da-f]{3,8}(?![\w-])|\b(?:rgba?|hsla?|hwb|(?:ok)?lab|(?:ok)?lch|color)\([^()\n]*\)/gi;
const bareColor =
  /(?:^|[;{\s])(?:color|background(?:-color)?|border(?:-color)?|outline(?:-color)?|fill|stroke|stop-color)\s*[:=]\s*["']?([a-z]+)(?=["';}\n]|$)/gim;
const allowedKeywords = new Set([
  "auto",
  "black",
  "currentcolor",
  "graytext",
  "highlight",
  "inherit",
  "initial",
  "none",
  "revert",
  "transparent",
  "unset",
  "white",
]);

function baseColor(value) {
  if (value.startsWith("#")) {
    const digits = value.slice(1).toLowerCase();
    const expanded =
      digits.length <= 4
        ? [...digits].map((digit) => digit + digit).join("")
        : digits;
    return expanded.slice(0, 6);
  }

  const rgb =
    /^rgba?\(\s*([\d.]+%?)[,\s]+([\d.]+%?)[,\s]+([\d.]+%?)(?=[\s,/)])/i.exec(
      value
    );
  if (!rgb) return undefined;

  return rgb
    .slice(1, 4)
    .map((channel) => {
      const value = channel.endsWith("%")
        ? (Number.parseFloat(channel) * 255) / 100
        : Number(channel);
      return Math.round(value).toString(16).padStart(2, "0");
    })
    .join("");
}

const approvedColors = new Set(
  [...palette.matchAll(colorLiteral)]
    .map(([value]) => baseColor(value))
    .filter(Boolean)
);
const approvedTokens = [...palette.matchAll(/(--monitor-[\w-]+)\s*:/g)].map(
  (match) => match[1]
);
const overrides = new RegExp("(?:" + approvedTokens.join("|") + ")\\s*:", "g");
const errors = [];

function check(file, source, offset = 0) {
  const matches = [
    ...[...source.matchAll(colorLiteral)].filter(([value]) => {
      if (/^rgba?\(\$color-(black|white),/i.test(value)) return false;
      return !approvedColors.has(baseColor(value));
    }),
    ...[...source.matchAll(bareColor)].filter(
      ([, value]) => !allowedKeywords.has(value.toLowerCase())
    ),
    ...source.matchAll(overrides),
  ];
  for (const match of matches) {
    const line = offset + source.slice(0, match.index).split("\n").length;
    errors.push(file + ":" + line + " " + match[0].trim());
  }
}

function checkDirectory(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const file = join(directory, entry.name);
    if (entry.isDirectory()) checkDirectory(file);
    else if (/\.(?:[jt]sx?|s[ac]ss|css|svg)$/.test(file))
      check(file, readFileSync(file, "utf8"));
  }
}

checkDirectory("app/admin/live");
check(
  "public/state-message.css",
  readFileSync("public/state-message.css", "utf8")
);
check(
  "public/live-grid-lines.js",
  readFileSync("public/live-grid-lines.js", "utf8")
);

const preview = readFileSync(previewPath, "utf8");
const sections = [
  /\/\* monitoring-palette:start \*\/[\s\S]*?\/\* monitoring-palette:end \*\//g,
  /<section id="preview-monitor"[\s\S]*?(?=<section id="preview-stats")/g,
  /<dialog id="preview-(?:used-hints|hint-image|hint-detail|feedback)"[\s\S]*?<\/dialog>/g,
];
for (const section of sections) {
  for (const match of preview.matchAll(section)) {
    check(
      previewPath,
      match[0],
      preview.slice(0, match.index).split("\n").length - 1
    );
  }
}

if (errors.length) {
  console.error(
    "모니터링 팔레트 색상을 사용하세요. 색상 변수는 " +
      palettePath +
      "에서 확인할 수 있어요.\n" +
      errors.join("\n")
  );
  process.exitCode = 1;
} else {
  console.log("모니터링 팔레트 검사 통과");
}
