import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { firebaseConfig } from "./firebase-config.js";
import { EVENT, invitee } from "./invite.js";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const provider = new GoogleAuthProvider();

const intro = document.getElementById("intro");
const letter = document.getElementById("letter");
const envelope = document.getElementById("envelope");
const question = document.getElementById("question");
const loginBtn = document.getElementById("google-login");
const loginError = document.getElementById("login-error");

loginBtn.addEventListener("click", async () => {
  loginError.textContent = "";
  loginBtn.disabled = true;
  try {
    if (!auth.currentUser) await signInWithPopup(auth, provider);
    goToLetter();
  } catch (err) {
    console.error(err);
    if (err.code !== "auth/popup-closed-by-user" && err.code !== "auth/cancelled-popup-request") {
      loginError.textContent = "로그인에 실패했어요. 다시 시도해 주세요.";
    }
    loginBtn.disabled = false;
  }
});

function show(from, to) {
  from.classList.remove("active");
  from.setAttribute("aria-hidden", "true");
  to.classList.add("active");
  to.removeAttribute("aria-hidden");
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// 편지 내용 채우기: 로그인한 사람 이름(선생님/학생) + 사은회 정보
async function fillInvite() {
  const { name, title, lang, enName } = await invitee(auth.currentUser);
  if (lang === "en") return fillInviteEnglish(enName);
  document.getElementById("invite-name").textContent = name;
  document.getElementById("invite-title").textContent = title;
  document.getElementById("thanks-name").textContent = name;
  document.getElementById("thanks-title").textContent = title;
  document.getElementById("invite-when").textContent = `${EVENT.date} ${EVENT.time}`;
  document.getElementById("invite-place").textContent = EVENT.place;
}

// 외국인 선생님·학생: 질문, 초대 문구, 클릭 안내, 인사말, No 문구를 영어로 바꿈
function fillInviteEnglish(name) {
  const $ = (sel) => question.querySelector(sel);
  document.documentElement.lang = "en";
  $(".title").hidden = true;
  $(".title-en").hidden = false;
  $(".invite-first .invite-text").innerHTML =
    `Dear <strong></strong>,<br>You are invited to<br>the Teacher Appreciation Ceremony<br>` +
    `on ${EVENT.en.date},<br>at ${EVENT.en.time} in ${EVENT.en.place}.`;
  $(".invite-first .invite-text strong").textContent = name;
  $(".invite-tap").textContent = "Click the letter";
  $(".invite-closing").innerHTML = "We would be grateful if you could join us.<br>See you there!";
  $(".refuse-text").innerHTML = "Are you sure?<br>Please think it over once more.";
  $(".thanks-text").innerHTML =
    "Dear <strong></strong>,<br>Thank you for all the precious lessons you have given us.<br>" +
    "On Wednesday morning, as you arrive at work, please pick up a gift " +
    "from the seniors in the 1st&#8209;floor lobby of Peter Hall!";
  $(".thanks-text strong").textContent = name;
  $(".thanks-note").textContent =
    "(If you don't come in through Peter Hall or arrive later in the day, we will visit you in the afternoon.)";
  $("#see-photos").textContent = "See our photos";
}

// ㅅㄴㅇ 글자가 돌면서 올라간 뒤 편지 화면으로 전환
function goToLetter() {
  fillInvite();
  intro.classList.add("leaving");
  const letters = intro.querySelectorAll(".letter");
  letters[letters.length - 1].addEventListener("animationend", () => {
    show(intro, letter);
    envelope.focus({ preventScroll: true });
  }, { once: true });
}

// 편지지가 질문 카드 자리까지 커지며 이어짐
function growPaperIntoCard() {
  const from = envelope.querySelector(".env-paper").getBoundingClientRect();
  const to = question.querySelector(".q-card").getBoundingClientRect();
  const flyer = document.createElement("div");
  flyer.className = "flyer frame";
  document.body.append(flyer);
  const box = (r) => ({ left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  return flyer.animate([box(from), box(to)], {
    duration: reduce ? 1 : 1000,
    easing: "cubic-bezier(.6, 0, .2, 1)",
    fill: "forwards",
  }).finished.then(() => flyer);
}

// 버튼이 나오기 전엔 문장이 카드 한가운데 오도록, 버튼 자리 절반만큼 내려 둠
function centerQuestion() {
  const choices = question.querySelector(".choices");
  const gap = parseFloat(getComputedStyle(choices).marginTop);
  const drop = (choices.offsetHeight + gap) / 2;
  question.querySelector(".q-card").style.setProperty("--drop", `${drop}px`);
}

// 편지를 열면 편지지가 커지며 질문이 슈욱 튀어나옴
envelope.addEventListener("click", async () => {
  if (envelope.classList.contains("open")) return;
  envelope.classList.add("open");
  letter.classList.add("opened");
  await wait(1150);
  const growing = growPaperIntoCard();
  letter.classList.add("whoosh");
  const flyer = await growing;
  centerQuestion();
  show(letter, question);
  requestAnimationFrame(() => flyer.remove());
});

// Yes: 질문이 사라진 뒤 그 자리에 "___ 선생님/학생, 그동안 … 감사했습니다" 감사·선물 안내
document.getElementById("yes").addEventListener("click", async () => {
  question.classList.remove("returned");
  question.classList.add("thanked");
  await wait(400);
  question.classList.add("thanks-in");
});

// 초대 문구가 나온 뒤 편지지를 한 번 클릭하면 "참석해 주시면 감사하겠습니다…" 가 나타남
// (Yes 버튼 클릭이 카드까지 전달되어 바로 넘어가지 않도록 버튼 클릭은 무시)
question.querySelector(".q-card").addEventListener("click", (e) => {
  if (e.target.closest("button")) return;
  if (question.classList.contains("invited")) question.classList.add("closing");
});

// No: "진심이십니까? 다시 한 번 생각해보시기 바랍니다." + Back 버튼
// Back: 문구가 사라지고 질문과 Yes/No 가 다시 나타남
const refuse = question.querySelector(".refuse");
const noBtn = document.getElementById("no");
const backBtn = document.getElementById("back");

noBtn.addEventListener("click", () => {
  question.classList.remove("returned");
  question.classList.add("refused");
  refuse.inert = false;
  backBtn.focus({ preventScroll: true });
});

backBtn.addEventListener("click", () => {
  question.classList.replace("refused", "returned");
  refuse.inert = true;
  noBtn.focus({ preventScroll: true });
});

// ---------- 사진: 감사 멘트의 "사진 보기" → 갤러리, 사진을 누르면 크게 보기 ----------
const photosPage = document.getElementById("photos");
const lightbox = photosPage.querySelector(".lightbox");
const photo = document.getElementById("photo");
const photoCount = document.getElementById("photo-count");
const thumbs = [...photosPage.querySelectorAll(".thumb")];
const PHOTOS = thumbs.map((t) => t.querySelector("img").getAttribute("src"));
let photoIndex = 0;
let lastThumb = null;

function setPhoto(i) {
  photoIndex = (i + PHOTOS.length) % PHOTOS.length;
  photo.src = PHOTOS[photoIndex];
  photo.alt = `Class of 2027 단체 사진 ${photoIndex + 1}`;
  photoCount.textContent = `${photoIndex + 1} / ${PHOTOS.length}`;
}

async function stepPhoto(delta) {
  photo.classList.add("swapping");
  await wait(250);
  setPhoto(photoIndex + delta);
  await photo.decode().catch(() => {});
  photo.classList.remove("swapping");
}

function openLightbox(i) {
  setPhoto(i);
  lightbox.hidden = false;
  document.getElementById("photo-next").focus({ preventScroll: true });
}

function closeLightbox() {
  lightbox.hidden = true;
  lastThumb?.focus({ preventScroll: true });
}

document.getElementById("see-photos").addEventListener("click", () => {
  photosPage.scrollTop = 0;
  show(question, photosPage);
  thumbs[0].focus({ preventScroll: true });
});
thumbs.forEach((t) => t.addEventListener("click", () => {
  lastThumb = t;
  openLightbox(Number(t.dataset.i));
}));
document.getElementById("photo-prev").addEventListener("click", () => stepPhoto(-1));
document.getElementById("photo-next").addEventListener("click", () => stepPhoto(1));
document.getElementById("lightbox-close").addEventListener("click", closeLightbox);
// 사진 바깥(어두운 배경)을 누르면 닫힘
lightbox.addEventListener("click", (e) => { if (e.target === lightbox) closeLightbox(); });
document.getElementById("photo-back").addEventListener("click", () => {
  show(photosPage, question);
  document.getElementById("see-photos").focus({ preventScroll: true });
});

// 크게 보기에서: 키보드 ← → / Esc, 휴대폰은 좌우로 밀어서 넘김
document.addEventListener("keydown", (e) => {
  if (lightbox.hidden) return;
  if (e.key === "ArrowLeft") stepPhoto(-1);
  if (e.key === "ArrowRight") stepPhoto(1);
  if (e.key === "Escape") closeLightbox();
});
let touchX = null;
lightbox.addEventListener("touchstart", (e) => { touchX = e.touches[0].clientX; }, { passive: true });
lightbox.addEventListener("touchend", (e) => {
  if (touchX === null) return;
  const dx = e.changedTouches[0].clientX - touchX;
  touchX = null;
  if (Math.abs(dx) > 40) stepPhoto(dx < 0 ? 1 : -1);
});
