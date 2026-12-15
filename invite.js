import { NAMES } from "./names.js";
import { SALT } from "./salt.js";

// 사은회 정보 — 확정되면 여기만 고치면 됩니다
export const EVENT = {
  date: "2026년 12월 16일(수)",
  time: "오후 4시",
  place: "305호",
  // 외국인 선생님·학생용 영어 문구
  en: {
    date: "Wednesday, December 16, 2026",
    time: "4:00 PM",
    place: "Room 305",
  },
};

// 명단은 이메일 대신 해시로 저장 (원본: roster/roster.js, 만들기: node roster/build.mjs)
async function hash(email) {
  const bytes = new TextEncoder().encode(SALT + email.trim().toLowerCase());
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 16);
}

const TITLES = { t: " 선생님", s: " 학생", p: " 교장선생님", v: " 교감선생님", g: " 관장님" };

// 명단에 없는 계정: 이름에 한글이 없으면 영어 문구로 보여 줌
const langOf = (name) => (/[가-힣]/.test(name) ? "ko" : "en");

// 로그인한 계정 → { name, title, lang, enName, student }
//   예) { name: "김빛나", title: " 선생님", lang: "ko", student: false }
//       { name: "Shannon Hudgens", ..., lang: "en", enName: "Mr. Hudgens" }  → "Dear Mr. Hudgens,"
// 명단에 없는 계정은 구글 프로필 이름(없으면 이메일 앞부분) + "님"
//   (mg숫자@ 형식의 학번 계정이면 학생으로 봄)
export async function invitee(user) {
  const email = user?.email ?? "";
  const found = email && NAMES[await hash(email)];
  if (found) {
    const [name, kind, lang, enName] = found;
    return { name, title: TITLES[kind], lang, enName: enName ?? name, student: kind === "s" };
  }
  const name = user?.displayName ?? email.split("@")[0];
  return { name, title: "님", lang: langOf(name), enName: name, student: /^mg\d+@/i.test(email) };
}
