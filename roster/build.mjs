// roster/roster.js(원본 명단, git에 안 올라감) → names.js(이메일을 해시로 바꾼 명단)
// 명단을 고친 뒤 실행: node roster/build.mjs
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import * as roster from "./roster.js";
import { SALT } from "../salt.js";

const { teachers, students } = roster;
const titles = roster.titles ?? {}; // 호칭이 다른 분 (p = 교장선생님, v = 교감선생님, g = 관장님)
const enNames = roster.enNames ?? {}; // 영어 초대장 호칭 (예: "Mr. Hudgens")
const korean = new Set(roster.korean ?? []); // 영어 이름이지만 한국어로 보여 줄 분

const hash = (email) =>
  createHash("sha256").update(SALT + email.trim().toLowerCase()).digest("hex").slice(0, 16);

// 이름에 한글이 없으면 영어, 단 korean 목록에 있으면 한국어
const langOf = (email, name) => (korean.has(email) || /[가-힣]/.test(name) ? "ko" : "en");

const row = (email, name, kind) => {
  const r = [hash(email), name, kind, langOf(email, name)];
  if (enNames[email]) r.push(enNames[email]);
  return r;
};

const rows = [
  ...Object.entries(teachers).map(([email, name]) => row(email, name, titles[email] ?? "t")),
  ...Object.entries(students).map(([email, name]) => row(email, name, "s")),
];

const body = rows.map(([h, ...v]) => `  "${h}": ${JSON.stringify(v)},`).join("\n");
writeFileSync(
  new URL("../names.js", import.meta.url),
  `// 자동 생성 파일 — 직접 고치지 말고 roster/roster.js 를 고친 뒤 node roster/build.mjs\n` +
    `// 이메일 해시 → [이름, 호칭 종류(t 선생님 | s 학생 | p 교장선생님 | v 교감선생님 | g 관장님), ko | en, 영어 호칭(있으면)]\n` +
    `export const NAMES = {\n${body}\n};\n`,
);
console.log(`names.js: ${rows.length}명`);
