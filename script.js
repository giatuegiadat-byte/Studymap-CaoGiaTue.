(() => {
let taiKhoanDangNhap = null;
let taiKhoanNapTheHe = 0;
let dangHoiTim = false;
const {
  questionBank: nganHangCauHoi,
  moRongToan,
  moRongHSGToan,
  moRongThuThachToan,
  moRongBoTroToan,
  moRongKHTN,
  moRongKHTNBoMon,
  moRongThuThachKHTN,
  moRongThuThachTiengAnh,
  moRongTiengAnh,
  moRongNganHang
} = window.studyMapQuestionBank;

["6", "7", "8", "9"].forEach((khoi) => {
  if (!nganHangCauHoi[khoi].tinhoc) nganHangCauHoi[khoi].tinhoc = [];
});

const tenMon = { toan: "Toán", khtn: "Khoa học tự nhiên", anh: "Tiếng Anh", tinhoc: "Tin học" };
const tenPhanMonKHTN = { ly: "Vật lý", hoa: "Hóa học", sinh: "Sinh học" };
const dangDe = {
  "15p": { ten: "Đề 15 phút", giay: 15 * 60 },
  giuaki: { ten: "Đề giữa kỳ", giay: 45 * 60 },
  cuoiki: { ten: "Đề cuối kỳ", giay: 60 * 60 },
  hsg: { ten: "Luyện nâng cao / HSG tham khảo", giay: 90 * 60 }
};
const keyNganHang = "studymap-question-bank";
const keyBaiLam = "studymap-attempts";
const keyBaiLamTaiKhoan = "studymap-attempts-user";
const keyChuoiHoc = "studymap-learning-streak";
function khoaChuoiHocHienTai() {
  return taiKhoanDangNhap ? `${keyChuoiHoc}:${taiKhoanDangNhap.uid}` : `${keyChuoiHoc}:guest`;
}

function trangThaiChuoiMacDinh() {
  return {
    streak: 0, longest: 0, gems: 0, hearts: 5, shields: 0, rainbow: false,
    food: 0, hunger: 20, lastHungerAt: 0, pet: "", petName: "", petXp: 0, petLevelPenalty: 0,
    petRecoveryCorrect: 0, petPenaltyCheckedDate: "", petLastStudiedDate: "",
    dailyCorrect: 0, dailyDate: "", lastFedDate: "", lastHungerDate: "",
    loginRewardDate: "", lastDate: "", history: [], claimed: {}
  };
}

function layNgayHomNay() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

function doiNgay(day, offset) {
  const date = new Date(`${day}T12:00:00`);
  date.setDate(date.getDate() + offset);
  return layNgayTheoDate(date);
}

function layNgayTheoDate(date) {
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 10);
}

function readChuoiHoc() {
  try {
    const storageKey = khoaChuoiHocHienTai();
    let raw = localStorage.getItem(storageKey);
    if (!raw && taiKhoanDangNhap
      && localStorage.getItem("studymap-learning-streak-migrated") !== "true") {
      raw = localStorage.getItem(keyChuoiHoc);
      if (raw) localStorage.setItem(storageKey, raw);
      localStorage.setItem("studymap-learning-streak-migrated", "true");
    } else if (!raw && !taiKhoanDangNhap) {
      raw = localStorage.getItem(keyChuoiHoc);
    }
    const state = raw ? JSON.parse(raw) : null;
    const defaults = trangThaiChuoiMacDinh();
    return state && typeof state === "object"
      ? { ...defaults, ...state, claimed: state.claimed || {} }
      : defaults;
  } catch (error) {
    console.error("Không đọc được trạng thái học tập đã lưu:", error);
    return trangThaiChuoiMacDinh();
  }
}

function saveChuoiHoc(state) {
  const storageKey = khoaChuoiHocHienTai();
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
    if (!taiKhoanDangNhap) localStorage.setItem(keyChuoiHoc, JSON.stringify(state));
  } catch (error) {
    console.error("Không lưu được trạng thái học tập trên trình duyệt:", error);
    hienTrangThaiLuu("Không lưu được trạng thái học tập trên thiết bị này.", true);
  }
}

function popupChuoi(tieuDe, moTa, nhan) {
  document.getElementById("popup-chuoi-tieu-de").textContent = tieuDe;
  document.getElementById("popup-chuoi-mo-ta").textContent = moTa;
  document.getElementById("popup-chuoi-nhan").textContent = nhan;
  document.getElementById("popup-chuoi").classList.remove("an");
}

function mocTiepTheoMucTieu(dailyCorrect) {
  if (dailyCorrect < 5) return 5;
  if (dailyCorrect < 10) return 10;
  if (dailyCorrect < 20) return 20;
  if (dailyCorrect < 30) return 30;
  return (Math.floor(dailyCorrect / 10) + 1) * 10;
}

function thuongMocMucTieu(milestone) {
  return milestone === 5 ? 5 : milestone === 10 ? 8 : milestone === 20 ? 12 : 15;
}

function taoPhaoHoa() {
  const layer = document.createElement("div");
  layer.className = "lop-phao-hoa";
  const colors = ["#f59e0b", "#22c55e", "#3b82f6", "#ec4899", "#8b5cf6"];
  for (let i = 0; i < 34; i += 1) {
    const piece = document.createElement("span");
    const angle = (Math.PI * 2 * i) / 34;
    const distance = 90 + Math.random() * 170;
    piece.style.setProperty("--dx", `${Math.cos(angle) * distance}px`);
    piece.style.setProperty("--dy", `${Math.sin(angle) * distance}px`);
    piece.style.setProperty("--mau", colors[i % colors.length]);
    piece.style.animationDelay = `${Math.random() * 0.12}s`;
    layer.append(piece);
  }
  document.body.append(layer);
  setTimeout(() => layer.remove(), 1400);
}

function capNhatChuoiHoc() {
  const today = layNgayHomNay();
  const state = readChuoiHoc();
  if (state.lastDate === today) {
    renderChuoiHoc(state);
    return state;
  }
  if (state.lastDate && doiNgay(state.lastDate, 1) === today) {
    state.streak += 1;
  } else if (state.lastDate && doiNgay(state.lastDate, 2) === today && state.shields > 0) {
    state.shields -= 1;
    state.streak += 1;
  } else {
    state.streak = 1;
  }
  state.longest = Math.max(state.longest, state.streak);
  state.lastDate = today;
  state.history = [...new Set([...(state.history || []), today])].slice(-60);
  let reward = 0;
  [3, 7, 14, 30, 60].forEach((milestone) => {
    if (state.streak === milestone && !state.claimed[milestone]) {
      state.claimed[milestone] = true;
      reward = milestone === 3 ? 5 : milestone === 7 ? 10 : milestone === 14 ? 20 : milestone === 30 ? 40 : 80;
      if (!taiKhoanDangNhap) state.gems += reward;
    }
  });
  if (!taiKhoanDangNhap) state.gems += reward || 1;
  saveChuoiHoc(state);
  renderChuoiHoc(state);
  popupChuoi(
    reward ? `Mốc ${state.streak} ngày!` : `${state.streak} ngày liên tiếp!`,
    taiKhoanDangNhap
      ? "Chuỗi học sẽ được đồng bộ cùng phần thưởng sau khi máy chủ xác minh câu trả lời đúng đầu tiên hôm nay."
      : reward ? `Tuyệt vời! Bạn nhận ${reward} viên kim cương để duy trì chuỗi học tập.` : "Mỗi ngày đều có tiến bộ nhỏ. Hôm nay bạn đã hoàn thành một buổi học!",
    reward ? "PHẦN THƯỞNG MỚI" : "CHƯƠNG TRÌNH ĐÃ THÊM CHUỖI"
  );
  taoPhaoHoa();
  return state;
}

function setPetCompanion(state, mood = "ready", message = "") {
  const companion = document.getElementById("pet-companion");
  if (!companion) return;
  companion.classList.remove("an");
  if (!state.pet) {
    companion.classList.remove("pet-vui", "pet-an", "pet-sai", "pet-no");
    document.getElementById("pet-companion-face").textContent = "🥚";
    const bubble = document.getElementById("pet-bubble");
    bubble.textContent = message || (typeof taiKhoanDangNhap !== "undefined" && taiKhoanDangNhap
      ? "Chọn 1 bạn thú để nở trứng!"
      : "Đăng nhập để nở pet và lưu chuỗi học!");
    return;
  }
  document.getElementById("pet-companion-face").textContent = {
    cat:"🐱", dog:"🐶", rabbit:"🐰", dragon:"🐲", robot:"🤖",
    owl:"🦉", fox:"🦊", "moon-cat":"🐈‍⬛", "season-pet":"🦄", "top-dragon":"🐉✨"
  }[state.pet] || "🐱";
  companion.classList.remove("pet-vui", "pet-an", "pet-sai", "pet-no");
  void companion.offsetWidth;
  if (mood !== "ready") companion.classList.add(`pet-${mood}`);
  const bubble = document.getElementById("pet-bubble");
  if (message) bubble.textContent = message;
}

function capNhatDoDoiPet(state) {
  if (!state.pet) return state;
  const today = layNgayHomNay();
  const now = Date.now();
  let changed = false;
  if (!Number.isFinite(Number(state.lastHungerAt)) || Number(state.lastHungerAt) <= 0) {
    state.lastHungerAt = now;
    changed = true;
  } else {
    const elapsedHours = Math.floor((now - Number(state.lastHungerAt)) / 3600000);
    if (elapsedHours > 0) {
      state.hunger = Math.max(0, Math.min(100, Number(state.hunger) || 0) - elapsedHours * 5);
      state.lastHungerAt = Number(state.lastHungerAt) + elapsedHours * 3600000;
      changed = true;
    }
  }
  state.lastHungerDate = today;
  if (state.petPenaltyCheckedDate !== today) {
    if (state.petLastStudiedDate) {
      const missedDays = Math.max(0, Math.round(
        (Date.parse(`${today}T00:00:00Z`) - Date.parse(`${state.petLastStudiedDate}T00:00:00Z`)) / 86400000
      ) - 1);
      if (missedDays > 0) {
        state.petLevelPenalty = Math.min(2, Math.max(0, Number(state.petLevelPenalty) || 0) + missedDays);
        state.petRecoveryCorrect = 0;
      }
    }
    state.petPenaltyCheckedDate = today;
    changed = true;
  }
  if (state.dailyDate !== today) {
    state.dailyDate = today;
    state.dailyCorrect = 0;
    changed = true;
  } else {
    state.dailyCorrect = Math.max(0, Number(state.dailyCorrect) || 0);
  }
  if (changed) {
    saveChuoiHoc(state);
  }
  return state;
}

function tienTrinhCapPet(xp = 0) {
  const thresholds = [0, 50, 130, 240, 380, 550, 750, 980, 1240, 1530, 1850];
  let level = 1;
  while (level < thresholds.length && xp >= thresholds[level]) level += 1;
  const start = thresholds[level - 1];
  const next = thresholds[level];
  return {
    level,
    current: xp - start,
    required: next === undefined ? 0 : next - start,
    percent: next === undefined ? 100 : Math.min(100, ((xp - start) / (next - start)) * 100),
    maxed: next === undefined
  };
}

function renderChuoiHoc(state = readChuoiHoc()) {
  state = capNhatDoDoiPet(state);
  const today = layNgayHomNay();
  document.getElementById("so-ngay-chuoi").textContent = state.streak;
  document.getElementById("so-gem").textContent = state.gems;
  document.getElementById("so-tim").textContent = state.hearts;
  const shieldCount = document.getElementById("so-khien");
  if (shieldCount) shieldCount.textContent = state.shields;
  document.getElementById("cua-hang-gem").textContent = state.gems;
  const petDoc = document.getElementById("pet-doc");
  document.getElementById("chuoi-hoc").classList.toggle("dang-chay", state.lastDate === today && state.streak > 0);
  if (state.pet) {
    petDoc.classList.remove("an");
    document.getElementById("pet-anh").textContent = { cat:"🐱", dog:"🐶", rabbit:"🐰", dragon:"🐲", robot:"🤖" }[state.pet] || "🐱";
    document.getElementById("pet-ten").textContent = state.petName || "Bạn nhỏ";
    document.getElementById("pet-thuc-an").textContent = state.food;
    document.getElementById("pet-doi").style.width = `${Math.min(100, state.hunger)}%`;
    const petProgress = tienTrinhCapPet(state.petXp || 0);
    const petLevelPenalty = Math.min(2, Math.max(0, Number(state.petLevelPenalty) || 0));
    const displayedPetLevel = Math.max(1, petProgress.level - petLevelPenalty);
    document.getElementById("pet-cap-do").textContent = `Cấp ${displayedPetLevel}`;
    document.getElementById("pet-kinh-nghiem").style.width = petLevelPenalty
      ? `${Math.min(5, Number(state.petRecoveryCorrect) || 0) / 5 * 100}%`
      : `${petProgress.percent}%`;
    document.getElementById("pet-xp-label").textContent = petLevelPenalty
      ? `Tụt ${petLevelPenalty} cấp · đúng ${Math.min(5, Number(state.petRecoveryCorrect) || 0)}/5 câu để hồi 1 cấp`
      : petProgress.maxed
        ? "Đã đạt cấp tối đa · Huyền thoại!"
        : `${petProgress.current}/${petProgress.required} XP tới cấp tiếp`;
    const dailyCorrect = Math.max(0, Number(state.dailyCorrect) || 0);
    const dailyRewardCapped = Boolean(taiKhoanDangNhap && dailyCorrect >= 30);
    const displayedDailyCorrect = dailyRewardCapped ? 30 : dailyCorrect;
    const nextMilestone = dailyRewardCapped ? 30 : mocTiepTheoMucTieu(displayedDailyCorrect);
    const previousMilestone = nextMilestone === 5 ? 0 : nextMilestone === 10 ? 5 : nextMilestone - 10;
    const nextReward = thuongMocMucTieu(nextMilestone);
    const dailyGoal = document.getElementById("pet-muc-tieu-ngay");
    const justReachedMilestone = !dailyRewardCapped && dailyCorrect > 0 && dailyCorrect === previousMilestone;
    document.getElementById("pet-muc-tieu-label").textContent = dailyRewardCapped
      ? "Đã đạt giới hạn nhận thưởng hôm nay · 30/30 câu"
      : justReachedMilestone
        ? `Mốc ${dailyCorrect} đạt! · +${nextReward} 💎`
        : `${dailyCorrect}/${nextMilestone} câu · +${nextReward} 💎`;
    const progressPercent = dailyRewardCapped
      ? 100
      : Math.min(100, (dailyCorrect - previousMilestone) / (nextMilestone - previousMilestone) * 100);
    document.getElementById("pet-tien-do-ngay").style.width = `${progressPercent}%`;
    dailyGoal.classList.toggle("hoan-thanh", justReachedMilestone || dailyRewardCapped);
    const progressBar = dailyGoal.querySelector('[role="progressbar"]');
    progressBar.setAttribute("aria-valuemax", dailyRewardCapped ? 30 : nextMilestone - previousMilestone);
    progressBar.setAttribute("aria-valuenow", dailyRewardCapped ? 30 : Math.max(0, dailyCorrect - previousMilestone));
    document.getElementById("pet-doc").classList.toggle("pet-dang-len-cap", petProgress.current === 0 && petProgress.level > 1);
    setPetCompanion(state, "ready", state.hunger <= 20
      ? "Mình đang đói nè… làm đúng để kiếm đồ ăn nhé!"
      : state.hunger > 70
        ? `No căng rồi! Mình đang ở cấp ${petProgress.level} ✨`
        : `Cấp ${petProgress.level} · học đúng để mình lên cấp nhé!`);
  } else {
    petDoc.classList.add("an");
    document.getElementById("pet-doc").classList.remove("pet-dang-len-cap");
    setPetCompanion(state);
  }
  document.querySelectorAll(".shop-buy").forEach((button) => {
    const price = Number(button.dataset.price);
    button.disabled = state.gems < price;
  });
  document.getElementById("chuoi-lua").classList.toggle("chay", state.streak > 0);
  document.getElementById("chuoi-lua").classList.toggle("rainbow", state.rainbow);
  const week = document.getElementById("tuan-chuoi");
  week.replaceChildren();
  const names = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
  for (let offset = -6; offset <= 0; offset += 1) {
    const day = doiNgay(today, offset);
    const date = new Date(`${day}T12:00:00`);
    const item = document.createElement("span");
    item.className = "ngay-chuoi" + (day === today ? " hom-nay" : "") + ((state.history || []).includes(day) ? " da-hoc" : "");
    item.innerHTML = `<i>${(state.history || []).includes(day) ? "✓" : ""}</i><b>${names[(date.getDay() + 6) % 7]}</b>`;
    week.append(item);
  }
}

function bayKimCuong(source, amount = 1) {
  const target = document.getElementById("nut-cua-hang")?.getBoundingClientRect();
  if (!target) return;
  for (let index = 0; index < Math.min(amount, 12); index += 1) {
    const diamond = document.createElement("span");
    diamond.className = "kim-cuong-bay";
    diamond.textContent = "💎";
    const rect = source?.getBoundingClientRect?.() || { left: window.innerWidth / 2, top: window.innerHeight / 2, width: 0, height: 0 };
    diamond.style.left = `${rect.left + rect.width / 2 + (Math.random() * 30 - 15)}px`;
    diamond.style.top = `${rect.top + rect.height / 2}px`;
    const targetX = target.left + target.width / 2;
    const targetY = target.top + target.height / 2;
    diamond.style.setProperty("--bay-y", `${targetY - rect.top}px`);
    diamond.animate([
      { transform: `translate(-50%, 0) scale(.7)`, left: `${rect.left + rect.width / 2}px`, top: `${rect.top + rect.height / 2}px` },
      { transform: `translate(-50%, -55px) scale(1.15)`, left: `${targetX}px`, top: `${targetY - 20}px`, opacity: 1, offset: 0.7 },
      { transform: `translate(-50%, 0) scale(.8)`, left: `${targetX}px`, top: `${targetY}px`, opacity: 0 }
    ], { duration: 850 + index * 35, easing: "cubic-bezier(.18,.7,.25,1)", fill: "forwards" });
    document.body.append(diamond);
    setTimeout(() => diamond.remove(), 1300);
  }
}

function congKimCuong(amount, source, answerProof) {
  const state = readChuoiHoc();
  capNhatDoDoiPet(state);
  const oldLevel = Math.max(
    1,
    tienTrinhCapPet(state.petXp || 0).level - Math.min(2, Math.max(0, Number(state.petLevelPenalty) || 0))
  );
  const previousDailyCorrect = Math.max(0, Number(state.dailyCorrect) || 0);
  const canEarnAnswerGems = !taiKhoanDangNhap || previousDailyCorrect < 30;
  if (!taiKhoanDangNhap && canEarnAnswerGems) state.gems += amount;
  state.dailyCorrect = previousDailyCorrect + amount;
  const rewardProgress = taiKhoanDangNhap ? Math.min(state.dailyCorrect, 30) : state.dailyCorrect;
  const completedMilestones = [];
  let nextMilestone = mocTiepTheoMucTieu(taiKhoanDangNhap ? Math.min(previousDailyCorrect, 30) : previousDailyCorrect);
  while (nextMilestone <= rewardProgress) {
    completedMilestones.push({ count: nextMilestone, reward: thuongMocMucTieu(nextMilestone) });
    if (!taiKhoanDangNhap) state.gems += thuongMocMucTieu(nextMilestone);
    nextMilestone = mocTiepTheoMucTieu(nextMilestone);
  }
  const milestoneReward = completedMilestones.reduce((total, milestone) => total + milestone.reward, 0);
  let recoveredLevels = 0;
  if (state.pet) {
    state.food += amount;
    state.hunger = Math.min(100, state.hunger + 3 * amount);
    state.petXp = (state.petXp || 0) + amount * 10;
    state.lastFedDate = layNgayHomNay();
    state.petLastStudiedDate = layNgayHomNay();
    if (Number(state.petLevelPenalty) > 0) {
      state.petRecoveryCorrect = (Number(state.petRecoveryCorrect) || 0) + amount;
      while (state.petRecoveryCorrect >= 5 && state.petLevelPenalty > 0) {
        state.petRecoveryCorrect -= 5;
        state.petLevelPenalty -= 1;
        recoveredLevels += 1;
      }
    } else {
      state.petRecoveryCorrect = 0;
    }
  }
  saveChuoiHoc(state);
  renderChuoiHoc(state);
  if (Number.isFinite(amount) && amount > 0 && answerProof) {
    window.studyMapFeatures?.claimReward("answer", answerProof);
  }
  if (canEarnAnswerGems && (!taiKhoanDangNhap || answerProof)) bayKimCuong(source, amount);
  const newLevel = state.pet
    ? Math.max(1, tienTrinhCapPet(state.petXp).level - Math.min(2, Math.max(0, Number(state.petLevelPenalty) || 0)))
    : oldLevel;
  if (state.pet && newLevel > oldLevel) {
    document.getElementById("pet-doc").classList.add("pet-dang-len-cap");
    setPetCompanion(state, "vui", `${recoveredLevels ? "Hồi lại cấp" : "Lên cấp"} ${newLevel}! Mình tự hào về bạn! 🎉`);
    taoPhaoHoa();
    popupChuoi(
      `Pet ${recoveredLevels ? "hồi lại cấp" : "lên cấp"} ${newLevel}!`,
      completedMilestones.length
        ? `Bạn vừa đạt mốc ${completedMilestones.map((milestone) => milestone.count).join(", ")} câu đúng và nhận thêm ${milestoneReward} kim cương!${recoveredLevels ? " Pet cũng hồi lại cấp." : ""}`
        : recoveredLevels
          ? "Bạn đã trả lời đúng 5 câu, pet hồi lại một cấp. Cấp pet và XP tích lũy vẫn được giữ!"
          : "Mỗi câu đúng giúp bạn thú trưởng thành. Tiếp tục học để mở thêm cấp mới nhé!",
      completedMilestones.length ? `LEVEL UP · +${milestoneReward} 💎` : "LEVEL UP"
    );
  } else if (recoveredLevels > 0) {
    setPetCompanion(state, "vui", `Tuyệt vời! Pet đã hồi lại ${recoveredLevels} cấp! 🎉`);
    popupChuoi(
      "Pet đã hồi cấp!",
      completedMilestones.length
        ? `Pet hồi lại ${recoveredLevels} cấp; bạn cũng nhận thêm ${milestoneReward} kim cương ở mốc ${completedMilestones.map((milestone) => milestone.count).join(", ")} câu đúng!`
        : `Bạn trả lời đúng ${recoveredLevels * 5} câu, pet đã hồi lại ${recoveredLevels} cấp!`,
      completedMilestones.length ? `HỒI CẤP · +${milestoneReward} 💎` : "HỒI CẤP"
    );
  } else if (completedMilestones.length) {
    const nextMilestoneMessage = taiKhoanDangNhap && state.dailyCorrect >= 30
      ? "Bạn đã đạt giới hạn nhận thưởng trong ngày. Ngày mai mình tiếp tục nhé!"
      : `Mốc kế tiếp là ${mocTiepTheoMucTieu(state.dailyCorrect)} câu đúng!`;
    popupChuoi(
      `Đạt mốc ${completedMilestones[completedMilestones.length - 1].count} câu đúng!`,
      `Bạn nhận thêm ${milestoneReward} kim cương. ${nextMilestoneMessage}`,
      `THƯỞNG HẰNG NGÀY · +${milestoneReward} 💎`
    );
  }
  return state;
}

function xuLyTraLoiDungSai(dung, source, answerProof) {
  const state = readChuoiHoc();
  if (dung) {
    const updatedState = congKimCuong(1, source, answerProof);
    const rewardMessage = taiKhoanDangNhap && updatedState.dailyCorrect > 30
      ? "Chính xác! Đã đủ lượt nhận thưởng hôm nay · +1 🍎 · +10 XP"
      : "Chính xác! +1 💎 · +1 🍎 · +10 XP";
    setPetCompanion(updatedState, "vui", rewardMessage);
    source?.classList?.remove("cau-dung-bay");
    void source?.offsetWidth;
    source?.classList?.add("cau-dung-bay");
  } else {
    setPetCompanion(state, "sai", "Không sao! Chúng mình xem lại rồi làm câu tiếp nhé.");
    if (state.hearts > 0) {
      state.hearts -= 1;
      saveChuoiHoc(state);
      renderChuoiHoc(state);
    }
    source?.classList?.remove("cau-sai-rung");
    void source?.offsetWidth;
    source?.classList?.add("cau-sai-rung");
    const rect = source?.getBoundingClientRect?.();
    if (rect) {
      const heart = document.createElement("span");
      heart.className = "heart-loss";
      heart.textContent = "−❤️";
      heart.style.left = `${rect.left + rect.width / 2}px`;
      heart.style.top = `${rect.top + 20}px`;
      document.body.append(heart);
      setTimeout(() => heart.remove(), 900);
    }
    if (state.hearts === 0 && !dangHoiTim) {
      window.setTimeout(() => window.studyMapFeatures?.showHeartRecovery(), 250);
    }
  }
}

function choPetAn() {
  const state = readChuoiHoc();
  if (!state.pet) {
    document.getElementById("popup-pet").classList.remove("an");
    return false;
  }
  if (state.food <= 0) {
    popupChuoi("Pet đang chờ món ăn!", "Trả lời đúng để nhận thêm thức ăn hoặc mua 5 phần tại cửa hàng.", "THỨC ĂN");
    return false;
  }
  state.food -= 1;
  state.hunger = Math.min(100, state.hunger + 12);
  state.lastHungerAt = Date.now();
  state.lastFedDate = layNgayHomNay();
  saveChuoiHoc(state);
  renderChuoiHoc(state);
  const pet = document.getElementById("pet-dau");
  pet.classList.remove("pet-an-vui");
  void pet.offsetWidth;
  pet.classList.add("pet-an-vui");
  setPetCompanion(readChuoiHoc(), "an", "Ngon quá! Cảm ơn bạn!");
  document.getElementById("pet-an").classList.add("vui");
  setTimeout(() => document.getElementById("pet-an").classList.remove("vui"), 600);
  const rect = document.getElementById("pet-dau").getBoundingClientRect();
  const food = document.createElement("span");
  food.className = "thuc-an-bay";
  food.textContent = "🍎";
  food.style.left = `${window.innerWidth / 2}px`;
  food.style.top = `${Math.max(90, rect.top + 20)}px`;
  food.style.setProperty("--food-y", `${rect.top - window.innerHeight / 2}px`);
  document.body.append(food);
  setTimeout(() => food.remove(), 1100);
  if (window.phatAmTuongTac) window.phatAmTuongTac("dung");
  return true;
}

function chonPet(pet, name) {
  const state = readChuoiHoc();
  state.pet = pet;
  state.petName = name;
  state.gems += 10;
  state.food += 5;
  state.hunger = 35;
  state.petXp = 0;
  state.petLevelPenalty = 0;
  state.petRecoveryCorrect = 0;
  state.petPenaltyCheckedDate = layNgayHomNay();
  state.petLastStudiedDate = layNgayHomNay();
  state.dailyCorrect = 0;
  state.dailyDate = layNgayHomNay();
  state.food = Math.max(state.food, 2);
  state.lastFedDate = layNgayHomNay();
  state.lastHungerDate = layNgayHomNay();
  state.lastHungerAt = Date.now();
  localStorage.setItem(`studymap-pet-chosen:${typeof taiKhoanDangNhap !== "undefined" ? (taiKhoanDangNhap?.uid || "guest") : "guest"}`, pet);
  saveChuoiHoc(state);
  renderChuoiHoc(state);
  window.studyMapFeatures?.petChanged(pet);
  document.getElementById("popup-pet").classList.add("an");
  setPetCompanion(state, "vui", `Chào bạn! Mình là ${name}, bắt đầu nào!`);
  taoPhaoHoa();
  popupChuoi(`Chào ${name}!`, "Trả lời đúng để nhận kim cương và thức ăn nuôi bạn nhỏ.", "BẠN HỌC MỚI");
}

function moPopupPetNeuCan(user) {
  if (!user) return;
  const state = readChuoiHoc();
  const key = `studymap-pet-chosen:${user.uid}`;
  if (!state.pet || !localStorage.getItem(key)) {
    setPetCompanion(state, "ready", "Đăng nhập thành công! Chọn pet để nhận 5 phần thức ăn!");
    document.getElementById("popup-pet").classList.remove("an");
  } else {
    const today = layNgayHomNay();
    if (state.loginRewardDate !== today) {
      state.gems += 10;
      state.food += 5;
      state.loginRewardDate = today;
      saveChuoiHoc(state);
      renderChuoiHoc(state);
      setPetCompanion(state, "vui", "Chào mừng trở lại! +10 💎 · +5 🍎 hôm nay!");
    }
  }
}

async function muaVatPham(type, price) {
  let state = readChuoiHoc();
  if (!["heart", "shield", "food"].includes(type)) {
    popupChuoi("Vật phẩm không khả dụng", "Vật phẩm này không còn được bán trong cửa hàng kim cương.", "CỬA HÀNG");
    return;
  }
  if (!taiKhoanDangNhap && state.gems < price) return;
  try {
    if (window.studyMapFeatures?.purchaseLegacy) {
      await window.studyMapFeatures.purchaseLegacy(type, price);
      state = readChuoiHoc();
    } else {
      if (state.gems < price) return;
      state.gems -= price;
    }
    if (type === "heart") state.hearts += 1;
    if (type === "shield") state.shields += 1;
    if (type === "food") state.food += 5;
    saveChuoiHoc(state);
    renderChuoiHoc(state);
    const messages = {
      heart: "Bạn nhận thêm 1 tim để tiếp tục hành trình.",
      shield: "Một khiên mới đã sẵn sàng bảo vệ chuỗi học.",
      food: "Pet của bạn có thêm 5 phần thức ăn."
    };
    popupChuoi("Đã mua thành công!", messages[type] || "Vật phẩm đã được cập nhật.", "CỬA HÀNG");
  } catch (error) {
    console.error("Không mua được vật phẩm cửa hàng:", error);
    popupChuoi("Chưa mua được vật phẩm", error.message, "CỬA HÀNG");
  }
}

window.congKimCuong = congKimCuong;
window.xuLyTraLoiDungSai = xuLyTraLoiDungSai;
window.capNhatChuoiHoc = capNhatChuoiHoc;
window.renderChuoiHoc = renderChuoiHoc;
renderChuoiHoc();
setPetCompanion(readChuoiHoc(), "ready", typeof taiKhoanDangNhap !== "undefined" && taiKhoanDangNhap
  ? "Chọn một bạn thú để bắt đầu!"
  : "Đăng nhập để nở pet và nhận 10 💎!");
document.getElementById("nut-dong-popup-chuoi").addEventListener("click", () => {
  document.getElementById("popup-chuoi").classList.add("an");
});
document.getElementById("popup-chuoi").addEventListener("click", (event) => {
  if (event.target.id === "popup-chuoi") event.currentTarget.classList.add("an");
});
document.getElementById("nut-cua-hang").addEventListener("click", () => {
  renderChuoiHoc();
  document.getElementById("popup-cua-hang").classList.remove("an");
});
document.getElementById("nut-dong-cua-hang").addEventListener("click", () => {
  document.getElementById("popup-cua-hang").classList.add("an");
});
document.getElementById("popup-cua-hang").addEventListener("click", (event) => {
  if (event.target.id === "popup-cua-hang") event.currentTarget.classList.add("an");
});
document.querySelectorAll(".shop-buy").forEach((button) => {
  button.addEventListener("click", () => muaVatPham(button.dataset.buy, Number(button.dataset.price)));
});
document.getElementById("pet-an").addEventListener("click", choPetAn);
document.getElementById("pet-dau").addEventListener("click", choPetAn);
document.getElementById("pet-companion-body").addEventListener("click", choPetAn);
document.querySelectorAll(".pet-option").forEach((button) => {
  button.addEventListener("click", () => chonPet(button.dataset.pet, button.dataset.name));
});
document.getElementById("nut-thoat-phong-hoc").addEventListener("click", () => {
  document.getElementById("trang-bai-hoc").classList.add("an");
  document.getElementById("trang-chu").classList.remove("an");
  window.scrollTo({ top: document.getElementById("khu-vuc-giao-trinh")?.offsetTop || 0, behavior: "smooth" });
});

const soCauMoiDang = { "15p": 10, giuaki: 20, cuoiki: 25, hsg: 12 };
const soCauDienDapAnMoiDang = { "15p": 2, giuaki: 6, cuoiki: 8, hsg: 5 };

let monDangChon = "";
let khoiDangChon = "6";
let dangDeDangChon = "15p";
let kyNangAnh = "";
let phanMonKHTNDangChon = "";
let tenHocSinh = "";
let nganHangMonDangChon = [];
let boCauHoiHienTai = [];
let cauHoiHienTai = 0;
let dapAnDaChon = [];
let diemTungCau = [];
let ghiChuTungCau = [];
let loiDocTungCau = [];
let daNgheMauLuyenNoi = false;
let daTraLoiCau = false;
let daNopBai = false;
let dangBoTro = false;
let dangLuyenTheoLoTrinh = false;
let bieuTuongKhenTruoc = "";
let thoiGianConLai = 0;
let boDemThoiGian = null;
let nhanDangGiongNoi = null;
let boGhiAmLuyenNoi = null;
let luongGhiAmLuyenNoi = null;
let cacPhanGhiAmLuyenNoi = [];
let boDemGhiAmLuyenNoi = null;
let boGhiAmBiHuy = false;
let phienLuyenNoi = 0;
let cauHoiDangSua = -1;
let tiengAnMuted = false;
let boPhatAmAnMung = null;
let firebaseAuth = null;
let firebaseDb = null;
let baiLamCaNhan = [];
const EMAIL_LINK_STORAGE_KEY = "studymap-email-link-signin";
const trangChu = document.getElementById("trang-chu");
const trangLamBai = document.getElementById("trang-lam-bai");
const trangTiengAnh = document.getElementById("trang-tieng-anh");
const trangKHTN = document.getElementById("trang-khtn");
const danhSachDapAn = document.getElementById("danh-sach-dap-an");
const phanHoiCau = document.getElementById("phan-hoi-cau");
const phanHoiNoi = document.getElementById("phan-hoi-noi");
const ghiChuAudio = document.getElementById("ghi-chu-audio");
const nutNgheMau = document.getElementById("nut-nghe-mau");
const nutNoi = document.getElementById("nut-noi");
const waveAmThanh = document.getElementById("wave-am-thanh");

function capNhatTienTrinhLuyenNoi(buocHienTai, hoanTat = false) {
  const cacBuoc = [...document.querySelectorAll("#cac-buoc-luyen-noi [data-buoc-noi]")];
  const chiSoHienTai = ["nghe", "noi", "ai"].indexOf(buocHienTai);
  cacBuoc.forEach((buoc, index) => {
    const daHoanTat = hoanTat || index < chiSoHienTai;
    buoc.classList.toggle("da-hoan-tat", daHoanTat);
    buoc.classList.toggle("dang-thuc-hien", !hoanTat && index === chiSoHienTai);
    if (!hoanTat && index === chiSoHienTai) {
      buoc.setAttribute("aria-current", "step");
    } else {
      buoc.removeAttribute("aria-current");
    }
  });
}

function hienTrang(trang) {
  [trangChu, trangTiengAnh, trangKHTN, trangLamBai].forEach((phan) => phan.classList.add("an"));
  trang.classList.remove("an");
  trang.classList.remove("trang-vao");
  void trang.offsetWidth;
  trang.classList.add("trang-vao");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function docLuuTru(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (error) {
    console.error(`Không đọc được dữ liệu StudyMap (${key}):`, error);
    const message = error instanceof Error ? error.message : String(error);
    hienTrangThaiLuu(`Không đọc được dữ liệu đã lưu (${message}). Hãy kiểm tra cài đặt/quyền lưu của trình duyệt.`, true);
    return fallback;
  }
}

function ghiLuuTru(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    hienTrangThaiLuu("Đã lưu dữ liệu cục bộ trên trình duyệt này.");
    return true;
  } catch (error) {
    console.error(`Không lưu được dữ liệu StudyMap (${key}):`, error);
    const message = error instanceof Error ? error.message : String(error);
    hienTrangThaiLuu(`Lưu thất bại (${message}). Hãy mở bằng cùng trình duyệt, cho phép lưu dữ liệu trang; nếu vẫn lỗi, xuất bản sao lưu JSON.`, true);
    window.alert("Không lưu được dữ liệu vào trình duyệt. Lỗi: " + message);
    return false;
  }
}

function hienTrangThaiLuu(message, isError = false) {
  const status = document.getElementById("trang-thai-luu");
  if (!status) return;
  status.textContent = message;
  status.classList.toggle("luu-that-bai", isError);
}

function khoaBaiLamHienTai() {
  return taiKhoanDangNhap
    ? `${keyBaiLamTaiKhoan}:${taiKhoanDangNhap.uid}`
    : keyBaiLam;
}

function capNhatTrangThaiTaiKhoan(message, isError = false) {
  const status = document.getElementById("trang-thai-tai-khoan");
  status.textContent = message;
  status.classList.toggle("luu-that-bai", isError);
}

function laFirebaseConfigHopLe(config) {
  return config && typeof config.apiKey === "string" && config.apiKey
    && !config.apiKey.startsWith("DAN_")
    && typeof config.projectId === "string" && config.projectId
    && !config.projectId.startsWith("TEN_")
    && typeof config.appId === "string" && config.appId
    && !config.appId.startsWith("DAN_")
    && typeof config.authDomain === "string" && config.authDomain
    && !config.authDomain.startsWith("TEN_");
}

async function dangNhapGoogle() {
  if (!firebaseAuth) {
    capNhatTrangThaiTaiKhoan(
      "Chưa kết nối Firebase. Điền cấu hình dự án trong firebase-config.js, bật Google ở Authentication và triển khai Firestore Rules.",
      true
    );
    return;
  }

  try {
    const provider = new firebase.auth.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    await firebaseAuth.signInWithPopup(provider);
  } catch (error) {
    console.error("Không đăng nhập được bằng Google:", error);
    if ([
      "auth/popup-blocked",
      "auth/operation-not-supported-in-this-environment",
      "auth/web-storage-unsupported"
    ].includes(error.code)) {
      try {
        await firebaseAuth.signInWithRedirect(new firebase.auth.GoogleAuthProvider());
        return;
      } catch (redirectError) {
        console.error("Không chuyển được sang đăng nhập Google bằng chuyển hướng:", redirectError);
        capNhatTrangThaiTaiKhoan(
          "Trình duyệt này không mở được Google Sign-In. Hãy thử mở StudyMap bằng Chrome/Safari đầy đủ hoặc dùng email xác minh bên dưới.",
          true
        );
        return;
      }
    }
    capNhatTrangThaiTaiKhoan(`Đăng nhập thất bại: ${error.message}`, true);
  }
}

async function dangNhapBangEmail() {
  if (!firebaseAuth) {
    capNhatTrangThaiTaiKhoan("Chưa kết nối Firebase Authentication. Hãy thử lại sau.", true);
    return;
  }

  const email = window.prompt("Nhập email của bạn. StudyMap sẽ gửi link xác minh để đăng nhập:");
  if (!email) return;
  const normalizedEmail = email.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    capNhatTrangThaiTaiKhoan("Email chưa đúng định dạng. Hãy kiểm tra và thử lại.", true);
    return;
  }

  try {
    await firebaseAuth.sendSignInLinkToEmail(normalizedEmail, {
      url: `${window.location.origin}${window.location.pathname}`,
      handleCodeInApp: true
    });
    try {
      window.localStorage.setItem(EMAIL_LINK_STORAGE_KEY, normalizedEmail);
    } catch (storageError) {
      console.warn("Không lưu được email đăng nhập vào trình duyệt; sẽ hỏi lại khi mở link:", storageError);
    }
    capNhatTrangThaiTaiKhoan(`Đã gửi link xác minh đến ${normalizedEmail}. Mở email trên thiết bị này để hoàn tất đăng nhập. Nếu bạn dưới độ tuổi Google yêu cầu phụ huynh, nhờ cha mẹ/người giám hộ hoàn tất xác minh.`);
  } catch (error) {
    console.error("Không gửi được link đăng nhập email:", error);
    let message = `Không gửi được email đăng nhập: ${error.message}`;
    if (["auth/unauthorized-continue-uri", "auth/unauthorized-domain"].includes(error.code)) {
      message = "Tên miền StudyMap chưa được cho phép trong Firebase Authentication.";
    } else if (error.code === "auth/operation-not-allowed") {
      message = "Email link chưa được bật. Chủ dự án cần bật Email/Password và Email link trong Firebase Authentication.";
    }
    capNhatTrangThaiTaiKhoan(message, true);
  }
}

async function hoanTatDangNhapBangEmail() {
  if (!firebaseAuth.isSignInWithEmailLink(window.location.href)) return;

  let email;
  try {
    email = window.localStorage.getItem(EMAIL_LINK_STORAGE_KEY);
  } catch (error) {
    console.warn("Không đọc được email đăng nhập đã lưu; sẽ hỏi lại:", error);
  }
  if (!email) {
    email = window.prompt("Nhập lại email đã nhận link đăng nhập để xác minh:");
  }
  if (!email) {
    capNhatTrangThaiTaiKhoan("Cần xác minh đúng email đã nhận link để đăng nhập.", true);
    return;
  }

  try {
    await firebaseAuth.signInWithEmailLink(email.trim(), window.location.href);
    try {
      window.localStorage.removeItem(EMAIL_LINK_STORAGE_KEY);
    } catch (storageError) {
      console.warn("Không xóa được email đăng nhập đã lưu:", storageError);
    }
    const cleanUrl = new URL(window.location.href);
    ["mode", "oobCode", "apiKey", "lang", "continueUrl", "tenantId"].forEach((key) => {
      cleanUrl.searchParams.delete(key);
    });
    window.history.replaceState(
      {},
      document.title,
      `${cleanUrl.pathname}${cleanUrl.search}${cleanUrl.hash}`
    );
  } catch (error) {
    console.error("Không hoàn tất được đăng nhập email:", error);
    capNhatTrangThaiTaiKhoan(
      `Link đăng nhập không hợp lệ hoặc đã hết hạn. Hãy gửi link mới rồi thử lại. (${error.code || error.message})`,
      true
    );
  }
}

async function dangXuatGoogle() {
  if (!firebaseAuth) {
    capNhatTrangThaiTaiKhoan("Chưa kết nối Firebase nên không thể đăng xuất.", true);
    return;
  }

  try {
    await firebaseAuth.signOut();
  } catch (error) {
    console.error("Không đăng xuất được tài khoản StudyMap:", error);
    capNhatTrangThaiTaiKhoan(`Không đăng xuất được: ${error.message}`, true);
  }
}

async function capNhatHoSoFirebase(user, khoi) {
  if (!firebaseDb || !user || !["6", "7", "8", "9"].includes(khoi)) return;
  try {
    await firebaseDb.collection("users").doc(user.uid).set({
      khoi,
      capNhatLuc: new Date().toISOString()
    }, { merge: true });
  } catch (error) {
    console.error("Không lưu được hồ sơ học tập:", error);
    capNhatTrangThaiTaiKhoan(`Không lưu được hồ sơ: ${error.message}`, true);
  }
}

async function napTienDoFirebase(user) {
  const theHeTaiKhoan = ++taiKhoanNapTheHe;
  taiKhoanDangNhap = user;
  tenHocSinh = user?.displayName || "Học sinh";
  const loginButton = document.getElementById("nut-dang-nhap-google");
  const emailLoginButton = document.getElementById("nut-dang-nhap-email");
  const logoutButton = document.getElementById("nut-dang-xuat-google");
  const roadmapLoginPrompt = document.getElementById("lo-trinh-dang-nhap");
  const roadmap = document.getElementById("noi-dung-lo-trinh");
  loginButton.textContent = user ? "Chuyển tài khoản Google" : "Đăng nhập Google";
  loginButton.classList.remove("an");
  emailLoginButton?.classList.toggle("an", Boolean(user));
  logoutButton.classList.toggle("an", !user);
  if (roadmapLoginPrompt) roadmapLoginPrompt.hidden = Boolean(user);
  roadmap.replaceChildren();

  if (!user) {
    baiLamCaNhan = [];
    renderChuoiHoc(readChuoiHoc());
    capNhatTrangThaiTaiKhoan("Đăng nhập bằng Google hoặc email để lưu tiến độ riêng và đồng bộ giữa các thiết bị.");
    veLoTrinhCaNhan([]);
    window.studyMapFeatures?.setUser(null);
    return;
  }

  capNhatTrangThaiTaiKhoan(`Đang tải lộ trình cho ${user.displayName || user.email || "tài khoản của bạn"}…`);
  try {
    const profile = await firebaseDb.collection("users").doc(user.uid).get();
    if (theHeTaiKhoan !== taiKhoanNapTheHe) return;
    const profileData = profile.exists ? profile.data() : {};
    const savedGrade = profileData.khoi;
    if (["6", "7", "8", "9"].includes(savedGrade)) {
      document.getElementById("khoi-hoc").value = savedGrade;
    }
    if (profileData.gameState && typeof profileData.gameState === "object") {
      localStorage.setItem(khoaChuoiHocHienTai(), JSON.stringify({
        ...trangThaiChuoiMacDinh(),
        ...profileData.gameState,
        claimed: profileData.gameState.claimed || {}
      }));
    } else {
      saveChuoiHoc(readChuoiHoc());
    }
    renderChuoiHoc(readChuoiHoc());
    const snapshots = await firebaseDb.collection("users").doc(user.uid)
      .collection("attempts").orderBy("thoiGian", "desc").limit(500).get();
    if (theHeTaiKhoan !== taiKhoanNapTheHe) return;
    baiLamCaNhan = snapshots.docs.map((snapshot) => snapshot.data());
    ghiLuuTru(khoaBaiLamHienTai(), baiLamCaNhan);
    moPopupPetNeuCan(user);
    capNhatTrangThaiTaiKhoan(`Đã đăng nhập: ${user.displayName || user.email}. Hồ sơ và phần thưởng được quản lý an toàn; lịch sử bài làm lưu trên thiết bị này.`);
    veLoTrinhCaNhan(baiLamCaNhan);
    window.studyMapFeatures?.setUser(user);
  } catch (error) {
    if (theHeTaiKhoan !== taiKhoanNapTheHe) return;
    console.error("Không tải được lộ trình cá nhân từ Firebase:", error);
    baiLamCaNhan = docLuuTru(khoaBaiLamHienTai(), []);
    renderChuoiHoc(readChuoiHoc());
    moPopupPetNeuCan(user);
    capNhatTrangThaiTaiKhoan(`Không tải được dữ liệu đám mây: ${error.message}. Kiểm tra Firestore Rules; tiến độ cục bộ vẫn được giữ.`, true);
    veLoTrinhCaNhan(Array.isArray(baiLamCaNhan) ? baiLamCaNhan : []);
    window.studyMapFeatures?.setUser(user);
  }
}

async function khoiTaoFirebase() {
  const config = window.studyMapFirebaseConfig;
  if (!laFirebaseConfigHopLe(config) || !window.firebase?.initializeApp
    || !window.firebase.auth || !window.firebase.firestore) {
    capNhatTrangThaiTaiKhoan("Lộ trình vẫn hoạt động cục bộ. Để đăng nhập và đồng bộ, cần kết nối Firebase trước.");
    veLoTrinhCaNhan(docLuuTru(keyBaiLam, []));
    return;
  }

  try {
    const app = window.firebase.apps.length ? window.firebase.app() : window.firebase.initializeApp(config);
    firebaseAuth = app.auth();
    firebaseDb = app.firestore();
    const loginButton = document.getElementById("nut-dang-nhap-google");
    const emailLoginButton = document.getElementById("nut-dang-nhap-email");
    loginButton.disabled = true;
    if (emailLoginButton) emailLoginButton.disabled = true;
    await firebaseAuth.setPersistence(window.firebase.auth.Auth.Persistence.LOCAL);
    await hoanTatDangNhapBangEmail();
    firebaseAuth.onAuthStateChanged((user) => {
      void napTienDoFirebase(user?.isAnonymous ? null : user);
    }, (error) => {
      console.error("Không xác định được phiên đăng nhập:", error);
      capNhatTrangThaiTaiKhoan(`Không kiểm tra được đăng nhập: ${error.message}`, true);
    });
    loginButton.disabled = false;
    if (emailLoginButton) emailLoginButton.disabled = false;
  } catch (error) {
    console.error("Không khởi tạo được Firebase:", error);
    capNhatTrangThaiTaiKhoan(`Không khởi tạo được Firebase: ${error.message}`, true);
  }
}

window.studyMapApp = {
  getUser: () => taiKhoanDangNhap,
  loginWithGoogle: dangNhapGoogle,
  loginWithEmail: dangNhapBangEmail,
  getState: () => readChuoiHoc(),
  getPetState: () => {
    const state = readChuoiHoc();
    capNhatDoDoiPet(state);
    return state;
  },
  feedPet: choPetAn,
  saveState: (state) => {
    saveChuoiHoc(state);
    renderChuoiHoc(state);
  },
  setCompanion: (pet) => {
    const state = readChuoiHoc();
    state.pet = pet || "";
    state.petName = {
      cat: "Mèo", dog: "Cún", rabbit: "Thỏ", dragon: "Rồng", robot: "Robot",
      owl: "Cú học giả", fox: "Cáo tinh anh", "moon-cat": "Mèo ánh trăng", "season-pet": "Pet mùa giải", "top-dragon": "Long Vân vinh danh"
    }[state.pet] || "";
    saveChuoiHoc(state);
    renderChuoiHoc(state);
    setPetCompanion(state, "vui", state.pet ? `Mình là ${state.petName}, cùng học nhé!` : "Hẹn gặp lại bạn đồng hành nhé!");
  },
  getFirebase: () => ({ auth: firebaseAuth, db: firebaseDb }),
  setGrade: (grade) => {
    if (!["6", "7", "8", "9"].includes(String(grade))) return;
    document.getElementById("khoi-hoc").value = String(grade);
    if (taiKhoanDangNhap) void capNhatHoSoFirebase(taiKhoanDangNhap, String(grade));
  },
  setHeartCount: (hearts) => {
    const state = readChuoiHoc();
    state.hearts = Math.max(0, Math.min(5, Math.floor(Number(hearts) || 0)));
    saveChuoiHoc(state);
    renderChuoiHoc(state);
  },
  startHeartRecovery: (subject) => {
    if (!["toan", "khtn", "anh", "tinhoc"].includes(subject)) return false;
    dangHoiTim = true;
    document.getElementById("dang-de").value = "15p";
    chonMon(subject, subject === "khtn" ? "ly" : subject === "anh" ? "doc" : "");
    return true;
  },
  isLearningLocked: () => readChuoiHoc().hearts <= 0 && !dangHoiTim,
  promptHeartRecovery: () => window.studyMapFeatures?.showHeartRecovery()
};

function veLoTrinhCaNhan(attempts) {
  const container = document.getElementById("noi-dung-lo-trinh");
  container.replaceChildren();
  const grade = document.getElementById("khoi-hoc").value;
  const gradeAttempts = attempts.filter((attempt) => String(attempt.khoi) === grade);
  if (gradeAttempts.length === 0) {
    const empty = document.createElement("p");
    empty.className = "lo-trinh-trong";
    empty.textContent = taiKhoanDangNhap
      ? `Chưa có kết quả lớp ${grade}. Làm một đề, mình sẽ dựa vào chủ đề cần luyện để xếp lộ trình cho bạn.`
      : "Chọn lớp và làm bài luyện tập; kết quả trên trình duyệt này sẽ tạo lộ trình gợi ý.";
    container.append(empty);
    return;
  }

  const average = gradeAttempts.reduce((sum, attempt) => sum + (Number(attempt.diem) || 0), 0) / gradeAttempts.length;
  const summary = document.createElement("div");
  summary.className = "lo-trinh-tom-tat";
  [
    [`${gradeAttempts.length}`, "lượt luyện"],
    [`${average.toFixed(1)}/10`, "điểm trung bình"],
    [new Date(gradeAttempts[0].thoiGian).toLocaleDateString("vi-VN"), "lần gần nhất"]
  ].forEach(([value, label]) => {
    const item = document.createElement("div");
    item.className = "lo-trinh-so";
    const strong = document.createElement("strong");
    strong.textContent = value;
    const caption = document.createElement("span");
    caption.textContent = label;
    item.append(strong, caption);
    summary.append(item);
  });
  container.append(summary);

  const topicStats = new Map();
  gradeAttempts.forEach((attempt) => {
    (attempt.phanTich || []).forEach((result) => {
      const skillOrSubject = attempt.mon === "Khoa học tự nhiên"
        ? attempt.phanMonKHTN
        : attempt.mon === "Tiếng Anh" ? attempt.kyNang : "";
      const key = [attempt.mon, skillOrSubject, result.topic].join("|");
      const item = topicStats.get(key) || {
        mon: attempt.mon,
        skillOrSubject,
        topic: result.topic,
        dung: 0,
        tong: 0
      };
      item.dung += Number(result.dung) || 0;
      item.tong += Number(result.tong) || 0;
      topicStats.set(key, item);
    });
  });
  const priorities = [...topicStats.values()]
    .filter((item) => item.tong > 0)
    .sort((first, second) =>
      (first.dung / first.tong) - (second.dung / second.tong)
      || second.tong - first.tong
    ).slice(0, 3);
  const title = document.createElement("h4");
  title.textContent = "Mục tiêu tiếp theo";
  container.append(title);
  priorities.forEach((item, index) => {
    const card = document.createElement("article");
    card.className = "lo-trinh-muc-tieu";
    const strong = document.createElement("strong");
    const rate = Math.round((item.dung / item.tong) * 100);
    strong.textContent = `${index + 1}. ${item.topic} · ${rate}%`;
    const description = document.createElement("p");
    description.textContent = `${item.mon}${item.skillOrSubject ? ` · ${item.skillOrSubject}` : ""} — ${item.dung}/${item.tong} câu/ý đúng. Ưu tiên luyện lại chủ đề này.`;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "nut-phu";
    button.textContent = `Luyện lại ${item.topic} →`;
    button.addEventListener("click", () => batDauLoTrinh(item, grade));
    card.append(strong, description, button);
    container.append(card);
  });
  if (!priorities.length) {
    const message = document.createElement("p");
    message.className = "lo-trinh-trong";
    message.textContent = "Chưa đủ dữ liệu theo chủ đề; tiếp tục làm thêm đề để cá nhân hóa mục tiêu.";
    container.append(message);
  }
}

function batDauLoTrinh(mucTieu, khoi) {
  if (window.studyMapApp?.isLearningLocked()) {
    window.studyMapFeatures?.showHeartRecovery();
    return;
  }
  document.getElementById("khoi-hoc").value = khoi;
  document.getElementById("dang-de").value = "15p";
  const mon = mucTieu.mon === "Toán" ? "toan"
    : mucTieu.mon === "Tiếng Anh" ? "anh" : "khtn";
  const phanMon = mon === "khtn"
    ? Object.keys(tenPhanMonKHTN).find((key) => tenPhanMonKHTN[key] === mucTieu.skillOrSubject)
    : mon === "anh" ? mucTieu.skillOrSubject : "";
  if (mon === "khtn" && !phanMon) {
    capNhatTrangThaiTaiKhoan(`Chưa xác định được phân môn cho chủ đề ${mucTieu.topic}.`, true);
    return;
  }

  khoiDangChon = khoi;
  dangDeDangChon = "15p";
  monDangChon = mon;
  kyNangAnh = mon === "anh" ? phanMon : "";
  phanMonKHTNDangChon = mon === "khtn" ? phanMon : "";
  dangBoTro = true;
  dangLuyenTheoLoTrinh = true;
  let bank;
  if (mon === "toan") {
    bank = [...nganHangCauHoi[khoi].toan, ...moRongToan(khoi), ...moRongThuThachToan(khoi)];
  } else if (mon === "khtn") {
    const original = nganHangCauHoi[khoi].khtn.filter((item) => phanMonCauHoiKHTN(item) === phanMon);
    const supplement = phanMon === "ly" ? moRongKHTN(khoi) : moRongKHTNBoMon(khoi, phanMon);
    bank = [...original, ...supplement, ...moRongThuThachKHTN(khoi, phanMon)];
  } else {
    bank = [
      ...nganHangCauHoi[khoi].anh.filter((item) => item.skill === kyNangAnh),
      ...moRongTiengAnh(kyNangAnh),
      ...moRongThuThachTiengAnh(khoi, kyNangAnh)
    ];
  }
  const topicQuestions = [...new Map(bank
    .filter((item) => item.topic === mucTieu.topic)
    .map((item) => [item.question, item])).values()];
  if (!topicQuestions.length) {
    dangBoTro = false;
    dangLuyenTheoLoTrinh = false;
    capNhatTrangThaiTaiKhoan(`Chưa có câu luyện bổ sung cho chủ đề ${mucTieu.topic}; hãy chọn đề môn học để luyện tiếp.`, true);
    return;
  }

  nganHangMonDangChon = bank;
  boCauHoiHienTai = taoDeHonHop(xaoTron(topicQuestions).slice(0, 30), topicQuestions.length, Math.min(6, topicQuestions.length));
  const tenMonHienThi = mon === "khtn"
    ? `KHTN · ${tenPhanMonKHTN[phanMon]}`
    : tenMon[mon];
  khoiTaoBaiThi(`${tenMonHienThi} · Lớp ${khoi} · Lộ trình: ${mucTieu.topic}`);
}

function laCauHoiHopLe(cauHoi) {
  return cauHoi && typeof cauHoi.question === "string" && cauHoi.question.trim()
    && Array.isArray(cauHoi.options) && cauHoi.options.length === 4
    && cauHoi.options.every((option) => typeof option === "string" && option.trim())
    && Number.isInteger(cauHoi.answer) && cauHoi.answer >= 0 && cauHoi.answer < 4
    && typeof cauHoi.topic === "string" && cauHoi.topic.trim()
    && typeof cauHoi.explanation === "string"
    && (!cauHoi.skill || ["doc", "nghe", "noi"].includes(cauHoi.skill))
    && (cauHoi.skill !== "nghe" || Boolean(cauHoi.listenText))
    && (cauHoi.skill !== "noi" || Boolean(cauHoi.speaking));
}

function napNganHangDaLuu() {
  const duLieu = docLuuTru(keyNganHang, null);
  if (!duLieu || typeof duLieu !== "object") return 0;
  let soCauNap = 0;
  Object.keys(nganHangCauHoi).forEach((khoi) => {
    ["toan", "khtn", "anh"].forEach((mon) => {
      const danhSach = duLieu[khoi]?.[mon];
      if (Array.isArray(danhSach) && danhSach.every(laCauHoiHopLe)) {
        nganHangCauHoi[khoi][mon] = danhSach;
        soCauNap += danhSach.length;
      } else if (danhSach !== undefined) {
        console.error(`Bỏ qua ngân hàng câu hỏi không hợp lệ: lớp ${khoi}, môn ${mon}.`);
      }
    });
  });
  if (soCauNap) hienTrangThaiLuu(`Đã nạp ${soCauNap} câu hỏi đã lưu trên trình duyệt này.`);
  return duLieu._studyMapVersion === 2 ? 2 : 1;
}

function xaoTron(danhSach) {
  const result = [...danhSach];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    [result[index], result[swap]] = [result[swap], result[index]];
  }
  return result;
}

function luuNganHang() {
  return ghiLuuTru(keyNganHang, { _studyMapVersion: 2, ...nganHangCauHoi });
}

function hienCongThuc(vung) {
  const walker = document.createTreeWalker(vung, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) {
    if (walker.currentNode.nodeValue.includes("$") || walker.currentNode.nodeValue.includes("\\(")) {
      nodes.push(walker.currentNode);
    }
  }
  nodes.forEach((node) => {
    const source = node.nodeValue;
    const parts = source.split(/(\$[^$]+\$|\\\([\s\S]*?\\\))/g);
    if (parts.length === 1) return;
    const fragment = document.createDocumentFragment();
    parts.forEach((part) => {
      if (!part) return;
      const isDelimited = (part.startsWith("$") && part.endsWith("$"))
        || (part.startsWith("\\(") && part.endsWith("\\)"));
      if (!isDelimited) {
        fragment.append(document.createTextNode(part));
        return;
      }
      const latex = part.startsWith("$") ? part.slice(1, -1) : part.slice(2, -2);
      fragment.append(taoMathML(latex));
    });
    node.parentNode.replaceChild(fragment, node);
  });
}

window.hienThiCongThucFallback = () => {
  document.querySelectorAll("#trang-chu, #trang-lam-bai, #trang-bai-hoc, #trang-tieng-anh, #trang-khtn")
    .forEach(hienCongThuc);
};

function taoMathML(latex) {
  const namespace = "http://www.w3.org/1998/Math/MathML";
  const symbols = {
    times: "×", cdot: "·", pi: "π", ne: "≠", le: "≤", leq: "≤", ge: "≥", geq: "≥",
    pm: "±", infty: "∞", approx: "≈", sum: "∑", Delta: "Δ", Omega: "Ω", theta: "θ",
    alpha: "α", beta: "β", gamma: "γ", degree: "°", circ: "°",
    lfloor: "⌊", rfloor: "⌋", lceil: "⌈", rceil: "⌉"
  };

  function node(type, children = [], text = "") {
    return { type, children, text };
  }

  function parse(source) {
    let index = 0;
    const readGroup = () => {
      while (/\s/.test(source[index] || "")) index += 1;
      if (source[index] !== "{") return readAtom();
      index += 1;
      const group = readSequence(true);
      if (source[index] === "}") index += 1;
      return node("mrow", group);
    };
    const readAtom = () => {
      if (source[index] === "{") return readGroup();
      if (source[index] === "\\") {
        index += 1;
        const commandStart = index;
        while (/[a-zA-Z]/.test(source[index] || "")) index += 1;
        const command = source.slice(commandStart, index) || source[index++];
        if (command === "frac") {
          return node("mfrac", [readGroup(), readGroup()]);
        }
        if (command === "sqrt") return node("msqrt", [readGroup()]);
        if (["text", "mathrm", "mathbf", "operatorname"].includes(command)) {
          const group = readGroup();
          return node("mtext", [], flatten(group));
        }
        if (["left", "right", "displaystyle", "limits"].includes(command)) return null;
        if ([",", ";", ":", "!", "quad", "qquad"].includes(command)) {
          return node("mtext", [], command === "qquad" ? " " : " ");
        }
        return node(symbols[command] ? "mo" : "mi", [], symbols[command] || command);
      }

      const char = source[index];
      if (/[0-9]/.test(char)) {
        const start = index++;
        while (/[0-9.,]/.test(source[index] || "")) index += 1;
        return node("mn", [], source.slice(start, index));
      }
      if (/[a-zA-Z]/.test(char)) {
        const start = index++;
        while (/[a-zA-Z]/.test(source[index] || "")) index += 1;
        const word = source.slice(start, index);
        return node(word.length === 1 ? "mi" : "mtext", [], word);
      }
      index += 1;
      if ("+-=<>:;|/(),.!".includes(char)) return node("mo", [], char);
      return node("mtext", [], char);
    };
    const readSequence = (stopAtBrace = false) => {
      const items = [];
      while (index < source.length && (!stopAtBrace || source[index] !== "}")) {
        if (/\s/.test(source[index])) {
          index += 1;
          continue;
        }
        if (source[index] === "^" || source[index] === "_") {
          const type = source[index++] === "^" ? "msup" : "msub";
          const script = readGroup();
          const previous = items.pop() || node("mtext", [], "");
          if ((previous.type === "msup" && type === "msub")
            || (previous.type === "msub" && type === "msup")) {
            items.push(node("msubsup", [
              previous.children[0],
              type === "msub" ? script : previous.children[1],
              type === "msup" ? script : previous.children[1]
            ]));
          } else {
            items.push(node(type, [previous, script]));
          }
          continue;
        }
        const item = readAtom();
        if (item) items.push(item);
      }
      return items;
    };
    return node("mrow", readSequence());
  }

  function flatten(ast) {
    return ast.text || ast.children.map(flatten).join("");
  }

  function build(ast) {
    const element = document.createElementNS(namespace, ast.type);
    if (ast.text) element.textContent = ast.text;
    ast.children.forEach((child) => element.append(build(child)));
    return element;
  }

  const math = document.createElementNS(namespace, "math");
  math.setAttribute("aria-label", latex.replace(/[${}\\]/g, ""));
  math.append(build(parse(latex)));
  const wrapper = document.createElement("span");
  wrapper.className = "cong-thuc";
  wrapper.append(math);
  return wrapper;
}

function capNhatDongHo() {
  const dongHo = document.getElementById("dong-ho");
  if (!dongHo) return;

  const phut = Math.floor(thoiGianConLai / 60);
  const giay = thoiGianConLai % 60;
  dongHo.textContent = `⏱ ${dangDe[dangDeDangChon].ten} · Thời gian còn lại: ${String(phut).padStart(2, "0")}:${String(giay).padStart(2, "0")}`;
}

function batDauDongHo() {
  clearInterval(boDemThoiGian);
  if (dangBoTro) {
    document.getElementById("dong-ho").textContent = "♻️ Bài bổ trợ · Không giới hạn thời gian";
    return;
  }

  thoiGianConLai = dangDe[dangDeDangChon].giay;
  capNhatDongHo();
  boDemThoiGian = setInterval(() => {
    thoiGianConLai -= 1;
    capNhatDongHo();
    if (thoiGianConLai <= 0) nopBai(true);
  }, 1000);
}

function phatPhaoHoa() {
  const lopPhu = document.createElement("div");
  lopPhu.className = "lop-phao-hoa";
  lopPhu.setAttribute("aria-hidden", "true");

  for (let i = 0; i < 32; i += 1) {
    const hat = document.createElement("span");
    const goc = (Math.PI * 2 * i) / 32;
    const khoangCach = 55 + Math.random() * 95;
    hat.style.setProperty("--dx", `${Math.cos(goc) * khoangCach}px`);
    hat.style.setProperty("--dy", `${Math.sin(goc) * khoangCach}px`);
    hat.style.setProperty("--mau", ["#ffca3a", "#ff595e", "#8ac926", "#1982c4", "#b5179e"][i % 5]);
    hat.style.animationDelay = `${Math.random() * 100}ms`;
    lopPhu.append(hat);
  }

  document.body.append(lopPhu);
  window.setTimeout(() => lopPhu.remove(), 1500);
}

async function phatAmPhanHoi(dung) {
  if (tiengAnMuted) return;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) {
    ghiChuAudio.textContent = "Trình duyệt này chưa hỗ trợ âm thanh phản hồi.";
    return;
  }

  try {
    if (!boPhatAmAnMung || boPhatAmAnMung.state === "closed") {
      boPhatAmAnMung = new AudioContextClass();
    }
    if (boPhatAmAnMung.state !== "running") await boPhatAmAnMung.resume();

    const now = boPhatAmAnMung.currentTime;
    const notes = dung
      ? [
        { frequency: 523.25, start: 0, duration: 0.25 },
        { frequency: 659.25, start: 0.1, duration: 0.27 },
        { frequency: 783.99, start: 0.2, duration: 0.3 },
        { frequency: 1046.5, start: 0.32, duration: 0.48 }
      ]
      : [
        { frequency: 392, start: 0, duration: 0.22 },
        { frequency: 329.63, start: 0.18, duration: 0.34 }
      ];
    notes.forEach(({ frequency, start: delay, duration }) => {
      const start = now + delay;
      const harmonics = [
        { multiplier: 1, volume: dung ? 0.17 : 0.13 },
        { multiplier: 2.01, volume: dung ? 0.04 : 0.025 }
      ];
      harmonics.forEach(({ multiplier, volume }) => {
        const oscillator = boPhatAmAnMung.createOscillator();
        const gain = boPhatAmAnMung.createGain();
        const peak = start + 0.02;
        oscillator.type = multiplier === 1 ? "triangle" : "sine";
        oscillator.frequency.setValueAtTime(frequency * multiplier, start);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(volume, peak);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
        oscillator.connect(gain);
        gain.connect(boPhatAmAnMung.destination);
        oscillator.start(start);
        oscillator.stop(start + duration + 0.02);
      });
    });
  } catch (error) {
    console.error("Không phát được âm thanh phản hồi:", error);
    ghiChuAudio.textContent = "Không phát được âm thanh phản hồi. Hãy kiểm tra âm lượng hoặc cài đặt âm thanh của trình duyệt.";
  }
}

async function phatAmTuongTac(loai = "click") {
  if (tiengAnMuted) return;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;

  try {
    if (!boPhatAmAnMung || boPhatAmAnMung.state === "closed") {
      boPhatAmAnMung = new AudioContextClass();
    }
    if (boPhatAmAnMung.state !== "running") await boPhatAmAnMung.resume();

    const notes = loai === "bat-dau"
      ? [{ frequency: 587.33, delay: 0, duration: 0.11 }, { frequency: 783.99, delay: 0.07, duration: 0.14 }]
      : loai === "dung"
        ? [{ frequency: 783.99, delay: 0, duration: 0.1 }, { frequency: 587.33, delay: 0.07, duration: 0.14 }]
        : [{ frequency: 740, delay: 0, duration: 0.055 }];

    notes.forEach(({ frequency, delay, duration }) => {
      const start = boPhatAmAnMung.currentTime + delay;
      const oscillator = boPhatAmAnMung.createOscillator();
      const gain = boPhatAmAnMung.createGain();
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(frequency, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(loai === "click" ? 0.025 : 0.055, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      oscillator.connect(gain);
      gain.connect(boPhatAmAnMung.destination);
      oscillator.start(start);
      oscillator.stop(start + duration + 0.01);
    });
  } catch (error) {
    console.warn("Không phát được âm thanh tương tác:", error);
  }
}

function moChonTiengAnh() {
  hienTrang(trangTiengAnh);
}

function moChonKHTN() {
  hienTrang(trangKHTN);
}

function taoThongBao(className, tieuDe, noiDung) {
  const khung = document.createElement("section");
  khung.className = className;
  const strong = document.createElement("strong");
  strong.textContent = tieuDe;
  const p = document.createElement("p");
  p.textContent = noiDung;
  khung.append(strong, p);
  return khung;
}

function chonMon(mon, kyNang = "") {
  if (window.studyMapApp?.isLearningLocked()) {
    window.studyMapFeatures?.showHeartRecovery();
    return;
  }
  tenHocSinh = taiKhoanDangNhap?.displayName || taiKhoanDangNhap?.email || "Học sinh (ẩn danh)";
  khoiDangChon = document.getElementById("khoi-hoc").value;
  dangDeDangChon = document.getElementById("dang-de").value;
  monDangChon = mon;
  kyNangAnh = mon === "anh" ? kyNang : "";
  phanMonKHTNDangChon = mon === "khtn" ? kyNang : "";
  dangBoTro = false;
  dangLuyenTheoLoTrinh = false;
  const khoaCauHoi = (cauHoi) => cauHoi.skill === "noi"
    ? `${cauHoi.question}|${cauHoi.speaking}`
    : cauHoi.question;

  let bank = nganHangCauHoi[khoiDangChon][mon].filter((cauHoi) => {
    if (mon !== "anh") return true;
    return cauHoi.skill === kyNangAnh;
  });
  if (mon === "tinhoc" && bank.length === 0 && window.studyMapData?.grades?.[khoiDangChon]?.tinhoc) {
    const course = window.studyMapData.grades[khoiDangChon].tinhoc;
    bank = course.lessons.flatMap((lesson) => lesson.exercises.map((item) => ({
      question: item.question,
      options: item.options,
      answer: item.answer,
      topic: lesson.title,
      explanation: item.explanation,
      challenge: item.level === "van-dung-cao"
    })));
  }
  if (mon === "toan" && bank.length < 35) {
    bank = [...new Map([...bank, ...moRongToan(khoiDangChon)]
      .map((cauHoi) => [khoaCauHoi(cauHoi), cauHoi])).values()];
  } else if (mon === "anh" && bank.length < 35) {
    bank = [...new Map([...bank, ...moRongTiengAnh(kyNangAnh)]
      .map((cauHoi) => [khoaCauHoi(cauHoi), cauHoi])).values()];
  }
  if (mon === "toan" && dangDeDangChon !== "hsg") {
    bank = [...new Map([...bank, ...moRongThuThachToan(khoiDangChon)]
      .map((cauHoi) => [khoaCauHoi(cauHoi), cauHoi])).values()];
  } else if (mon === "anh") {
    bank = [...new Map([...bank, ...moRongThuThachTiengAnh(khoiDangChon, kyNangAnh)]
      .map((cauHoi) => [khoaCauHoi(cauHoi), cauHoi])).values()];
  }
  if (mon === "khtn") {
    bank = bank.filter((cauHoi) => phanMonCauHoiKHTN(cauHoi) === phanMonKHTNDangChon);
    const supplement = phanMonKHTNDangChon === "ly"
      ? moRongKHTN(khoiDangChon)
      : moRongKHTNBoMon(khoiDangChon, phanMonKHTNDangChon);
    const challenge = moRongThuThachKHTN(khoiDangChon, phanMonKHTNDangChon);
    const questionsByText = new Map([...bank, ...supplement, ...challenge].map((cauHoi) => [cauHoi.question, cauHoi]));
    nganHangMonDangChon = [...questionsByText.values()];
  } else {
    nganHangMonDangChon = dangDeDangChon === "hsg" && mon === "toan"
      ? moRongHSGToan(khoiDangChon)
      : bank;
  }
  boCauHoiHienTai = taoDeHonHop(
    nganHangMonDangChon,
    soCauMoiDang[dangDeDangChon],
    soCauDienDapAnMoiDang[dangDeDangChon],
    dangDeDangChon === "hsg"
  );

  if (boCauHoiHienTai.length < soCauMoiDang[dangDeDangChon]) {
    if (dangHoiTim) dangHoiTim = false;
    window.alert(`Ngân hàng câu hỏi hiện chưa đủ ${soCauMoiDang[dangDeDangChon]} câu khác nhau cho bài này.`);
    return;
  }

  const tenKyNang = { nghe: " · Luyện nghe", noi: " · Luyện nói", doc: " · Từ vựng & ngữ pháp" };
  const tenMonHienThi = mon === "khtn"
    ? `KHTN · ${tenPhanMonKHTN[phanMonKHTNDangChon]}`
    : tenMon[mon];
  khoiTaoBaiThi(`${tenMonHienThi} · Lớp ${khoiDangChon}${tenKyNang[kyNangAnh] || ""} · ${dangDe[dangDeDangChon].ten}`);
}

function phanMonCauHoiKHTN(cauHoi) {
  if (Object.hasOwn(tenPhanMonKHTN, cauHoi.phanMon)) return cauHoi.phanMon;
  const chuDe = `${cauHoi.topic} ${cauHoi.question}`.toLocaleLowerCase("vi");
  if (/quang hợp|tế bào|thực vật|sinh trưởng|sinh thái|chuỗi thức ăn|di truyền|mendel|gene|gen|cơ thể sống|hô hấp|hệ tiêu hóa|tuần hoàn/.test(chuDe)) {
    return "sinh";
  }
  if (/tinh khiết|hỗn hợp|tách chất|nguyên tử|nguyên tố|phân tử|biến đổi hóa học|acid|axit|base|bazơ|hóa học/.test(chuDe)) {
    return "hoa";
  }
  return "ly";
}

function xaoTronXenKeDoKho(bank, soLuong, uuTienCauKho = false) {
  const cauKho = xaoTron(bank.filter((cauHoi) => cauHoi.challenge === true));
  const cauDe = xaoTron(bank.filter((cauHoi) => cauHoi.challenge !== true));
  if (uuTienCauKho) return [...cauKho, ...cauDe].slice(0, soLuong);
  const soCauThuThach = Math.min(cauKho.length, Math.ceil(soLuong * 0.6));
  const soCauThuong = Math.min(cauDe.length, soLuong - soCauThuThach);
  const daChon = [
    ...cauKho.slice(0, soCauThuThach),
    ...cauDe.slice(0, soCauThuong)
  ];
  if (daChon.length < soLuong) {
    daChon.push(...cauKho.slice(soCauThuThach), ...cauDe.slice(soCauThuong));
  }
  return xaoTron(daChon).slice(0, soLuong);
}

function taoDeHonHop(bank, soLuong, soCauDienDapAn, uuTienCauKho = false) {
  const questions = xaoTronXenKeDoKho(bank, soLuong, uuTienCauKho);
  const candidates = xaoTron(questions
    .map((question, index) => ({ question, index }))
    .filter(({ question }) => question.skill !== "noi" && Array.isArray(question.options)
      && Number.isInteger(question.answer) && question.options[question.answer]
      && laCauHoiDapAnSo(question))
  ).slice(0, soCauDienDapAn);
  const answerIndices = new Set(candidates.map(({ index }) => index));
  return questions.map((question, index) => {
  if (!Array.isArray(question.options)) return question;
  const options = xaoTron(question.options.map((option, optionIndex) => ({
    option,
    correct: optionIndex === question.answer
  })));
  const randomizedQuestion = {
    ...question,
    options: options.map(({ option }) => option),
    answer: options.findIndex(({ correct }) => correct)
  };
  return answerIndices.has(index)
    ? {
      ...randomizedQuestion,
      loaiCauHoi: "dien-dap-an"
    }
    : randomizedQuestion;
  });
}

function laCauHoiDapAnSo(cauHoi) {
  const prompt = cauHoi.question.normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLocaleLowerCase("vi");
  const asksForNumber = /^(?:\s*(?:hay\s+)?(?:tinh|tim|giai)\b|.*\b(?:bao nhieu|calculate|solve|how many|how much)\b)/i;
  return /\d/.test(cauHoi.options[cauHoi.answer]) && asksForNumber.test(prompt);
}

function soSanhDapAnTuLuan(dapAn, dapAnMau) {
  return window.studyMapGrading.compare(dapAn, dapAnMau);
}

function diemBaiTuLuanNhieuY(cauHoi, dapAn) {
  if (!Array.isArray(dapAn) || dapAn.length !== cauHoi.parts.length) return 0;
  const tongTrongSo = cauHoi.parts.reduce((tong, y) => tong + (y.points || 1), 0);
  const diemDatDuoc = cauHoi.parts.reduce((tong, y, index) =>
    tong + (soSanhDapAnTuLuan(dapAn[index], y.answer) ? y.points || 1 : 0), 0);
  return tongTrongSo ? diemDatDuoc / tongTrongSo : 0;
}

function laTraLoiDung(cauHoi, dapAn) {
  if (cauHoi.loaiCauHoi === "tu-luan-nhieu-y") {
    return diemBaiTuLuanNhieuY(cauHoi, dapAn) === 1;
  }
  if (cauHoi.loaiCauHoi !== "dien-dap-an") return dapAn === cauHoi.answer;
  return soSanhDapAnTuLuan(dapAn, cauHoi.options[cauHoi.answer]);
}

function khoiTaoBaiThi(tieuDe) {
  phienLuyenNoi += 1;
  cauHoiHienTai = 0;
  dapAnDaChon = Array(boCauHoiHienTai.length).fill(null);
  diemTungCau = Array(boCauHoiHienTai.length).fill(null);
  ghiChuTungCau = Array(boCauHoiHienTai.length).fill("");
  loiDocTungCau = Array(boCauHoiHienTai.length).fill("");
  daNgheMauLuyenNoi = false;
  daTraLoiCau = false;
  daNopBai = false;
  trangLamBai.classList.toggle("luyen-noi", monDangChon === "anh" && kyNangAnh === "noi");
  document.getElementById("cac-buoc-luyen-noi").classList.toggle(
    "an",
    monDangChon !== "anh" || kyNangAnh !== "noi"
  );
  capNhatTienTrinhLuyenNoi("nghe");
  document.getElementById("ten-mon").textContent = tieuDe;
  hienTrang(trangLamBai);
  document.getElementById("nut-sau").classList.remove("an");
  document.getElementById("nut-nghe").classList.toggle(
    "an",
    monDangChon === "toan" || (monDangChon === "anh" && kyNangAnh !== "nghe")
  );
  document.getElementById("nut-noi").classList.toggle("an", monDangChon !== "anh" || kyNangAnh !== "noi");
  nutNoi.textContent = "🎙 Ghi âm chấm AI";
  nutNoi.setAttribute("aria-pressed", "false");
  document.getElementById("nut-noi").disabled = false;
  waveAmThanh.classList.add("an");

  batDauDongHo();
  hienThiCauHoi();
}

function phatAudioCauHoi() {
  const cauHoi = boCauHoiHienTai[cauHoiHienTai];
  if (!("speechSynthesis" in window)) {
    ghiChuAudio.textContent = "Trình duyệt này chưa hỗ trợ đọc câu hỏi thành tiếng.";
    return;
  }

  window.speechSynthesis.cancel();
  const phatNgon = new SpeechSynthesisUtterance(cauHoi.listenText || cauHoi.question.replace(/\$/g, ""));
  phatNgon.lang = monDangChon === "anh" ? "en-US" : "vi-VN";
  phatNgon.rate = 0.9;
  phatNgon.onerror = () => {
    ghiChuAudio.textContent = "Không phát được audio. Hãy thử lại hoặc kiểm tra giọng đọc của thiết bị.";
  };
  window.speechSynthesis.speak(phatNgon);
}

function hienThiCauHoi() {
  const cauHoi = boCauHoiHienTai[cauHoiHienTai];
  daTraLoiCau = dapAnDaChon[cauHoiHienTai] !== null;
  daNgheMauLuyenNoi = false;
  nutNgheMau.disabled = false;
  document.getElementById("nut-noi").disabled = monDangChon === "anh" && kyNangAnh === "noi";
  phanHoiCau.replaceChildren();
  phanHoiNoi.replaceChildren();
  danhSachDapAn.replaceChildren();

  const nhanCauHoi = dangDeDangChon === "hsg" ? "Bài" : "Câu";
  document.getElementById("cau-so").textContent =
    `${dangBoTro ? "Bài bổ trợ · " : ""}${nhanCauHoi} ${cauHoiHienTai + 1} / ${boCauHoiHienTai.length} · ${cauHoi.topic}${cauHoi.challenge ? " · ⚡ Thử thách" : ""}`;
  document.getElementById("de-bai").textContent = cauHoi.question;
  document.getElementById("tien-do").style.width =
    `${(cauHoiHienTai / boCauHoiHienTai.length) * 100}%`;
  document.getElementById("nut-sau").disabled = !daTraLoiCau;
  document.getElementById("nut-sau").textContent =
    cauHoiHienTai === boCauHoiHienTai.length - 1
      ? "Xem phân tích →"
      : dangDeDangChon === "hsg" ? "Bài tiếp theo →" : "Câu tiếp theo →";
  document.getElementById("nut-nghe").classList.toggle(
    "an",
    monDangChon === "toan" || (monDangChon === "anh" && kyNangAnh !== "nghe")
  );
  document.getElementById("nut-noi").classList.toggle("an", monDangChon !== "anh" || kyNangAnh !== "noi");
  nutNgheMau.classList.toggle("an", monDangChon !== "anh" || kyNangAnh !== "noi");
  nutNoi.textContent = "🎙 Ghi âm chấm AI";
  nutNoi.setAttribute("aria-pressed", "false");
  waveAmThanh.classList.add("an");
  document.getElementById("nut-noi").disabled = monDangChon === "anh" && kyNangAnh === "noi"
    && !daNgheMauLuyenNoi;
  capNhatTienTrinhLuyenNoi("nghe");
  ghiChuAudio.textContent = kyNangAnh === "nghe"
    ? "Nghe đoạn thoại rồi chọn đáp án. Có thể nghe lại trước khi trả lời."
    : kyNangAnh === "noi"
      ? "Bắt đầu bằng cách nghe câu mẫu. Sau đó đọc lại để nhận góp ý phát âm từ Gemini AI."
      : monDangChon === "khtn"
      ? "Bấm “Nghe câu hỏi” để nghe nội dung bằng giọng đọc tiếng Việt."
      : "";

  if (kyNangAnh === "noi") {
    const prompt = document.createElement("p");
    prompt.className = "cau-mau-noi";
    const nhanCauMau = document.createElement("span");
    nhanCauMau.className = "nhan-cau-mau";
    nhanCauMau.textContent = "Câu mẫu · Hãy đọc thành tiếng";
    const noiDungCauMau = document.createElement("span");
    noiDungCauMau.className = "noi-dung-cau-mau";
    noiDungCauMau.textContent = `“${cauHoi.speaking}”`;
    prompt.append(nhanCauMau, noiDungCauMau);
    danhSachDapAn.append(prompt);
  } else if (cauHoi.loaiCauHoi === "tu-luan-nhieu-y") {
    const huongDan = document.createElement("p");
    huongDan.className = "huong-dan-tu-luan";
    huongDan.textContent = "Tự luận nhiều ý · Nhập kết quả cuối từng ý để máy chấm; hãy trình bày lời giải ra giấy.";
    danhSachDapAn.append(huongDan);
    cauHoi.parts.forEach((y, index) => {
      const nhan = document.createElement("label");
      nhan.className = "nhan-y-tu-luan";
      nhan.textContent = `Ý ${y.label}. ${y.prompt}`;
      const input = document.createElement("textarea");
      input.className = "dap-an-tu-luan";
      input.rows = 2;
      input.maxLength = 500;
      input.placeholder = `Đáp án ý ${y.label}`;
      input.setAttribute("aria-label", `Đáp án ý ${y.label}`);
      input.dataset.partIndex = String(index);
      input.disabled = daTraLoiCau;
      danhSachDapAn.append(nhan, input);
    });
    const button = document.createElement("button");
    button.type = "button";
    button.className = "nut-chinh nut-cham-tu-luan";
    button.textContent = "Chấm bài";
    button.disabled = daTraLoiCau;
    button.addEventListener("click", () => {
      const answers = [...danhSachDapAn.querySelectorAll("textarea[data-part-index]")]
        .map((input) => input.value.trim());
      if (answers.every((answer) => !answer)) {
        ghiChuAudio.textContent = "Hãy nhập đáp án ít nhất một ý trước khi chấm.";
        danhSachDapAn.querySelector("textarea")?.focus();
        return;
      }
      traLoi(answers);
    });
    danhSachDapAn.append(button);
  } else if (cauHoi.loaiCauHoi === "dien-dap-an") {
    const huongDan = document.createElement("p");
    huongDan.className = "huong-dan-tu-luan";
    huongDan.textContent = "Đáp án ngắn · Nhập chính xác kết quả số; có thể kèm đơn vị.";
    const input = document.createElement("textarea");
    input.className = "dap-an-tu-luan";
    input.rows = 2;
    input.maxLength = 500;
    input.placeholder = "Nhập kết quả số";
    input.setAttribute("aria-label", "Đáp án số");
    input.disabled = daTraLoiCau;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "nut-chinh nut-cham-tu-luan";
    button.textContent = "Chấm đáp án";
    button.disabled = daTraLoiCau;
    button.addEventListener("click", () => {
      const dapAn = input.value.trim();
      if (!dapAn) {
        ghiChuAudio.textContent = "Hãy nhập đáp án trước khi chấm.";
        input.focus();
        return;
      }
      traLoi(dapAn);
    });
    danhSachDapAn.append(huongDan, input, button);
  } else {
    cauHoi.options.forEach((luaChon, index) => {
      const label = document.createElement("label");
      label.className = "lua-chon";
      const input = document.createElement("input");
      input.type = "radio";
      input.name = "dap-an";
      input.value = String(index);
      input.checked = dapAnDaChon[cauHoiHienTai] === index;
      input.disabled = daTraLoiCau;
      input.addEventListener("change", () => traLoi(index));
      const text = document.createElement("span");
      text.textContent = luaChon;
      label.append(input, text);
      danhSachDapAn.append(label);
    });
  }

  if (daTraLoiCau) hienThiPhanHoi(cauHoi, dapAnDaChon[cauHoiHienTai]);
  hienCongThuc(trangLamBai);
  trangLamBai.classList.remove("cau-hoi-dang-doi");
  void document.getElementById("de-bai").offsetWidth;
  trangLamBai.classList.add("cau-hoi-dang-doi");
  window.setTimeout(() => trangLamBai.classList.remove("cau-hoi-dang-doi"), 500);
}

function traLoi(luaChon, ghiChu = "", diemMotCau = null) {
  if (daTraLoiCau) return;
  daTraLoiCau = true;
  dapAnDaChon[cauHoiHienTai] = luaChon;

  const cauHoi = boCauHoiHienTai[cauHoiHienTai];
  const dung = laTraLoiDung(cauHoi, luaChon);
  const selectedAnswer = typeof luaChon === "number" ? cauHoi.options?.[luaChon] : luaChon;
  let answerProof = null;
  if (cauHoi.loaiCauHoi === "tu-luan-nhieu-y"
    && typeof cauHoi.question === "string"
    && Array.isArray(luaChon)) {
    answerProof = {
      source: "parts",
      question: cauHoi.question,
      answers: luaChon
    };
  } else if (typeof cauHoi.question === "string"
    && Array.isArray(cauHoi.options)
    && typeof selectedAnswer === "string") {
    answerProof = {
      source: "bank",
      question: cauHoi.question,
      options: cauHoi.options,
      answer: selectedAnswer,
      mode: cauHoi.loaiCauHoi === "dien-dap-an" ? "text" : "choice"
    };
  }
  if (window.xuLyTraLoiDungSai) {
    const source = document.getElementById("de-bai") || danhSachDapAn;
    window.xuLyTraLoiDungSai(dung, source, answerProof);
  }
  diemTungCau[cauHoiHienTai] = diemMotCau === null
    ? cauHoi.loaiCauHoi === "tu-luan-nhieu-y"
      ? diemBaiTuLuanNhieuY(cauHoi, luaChon)
      : dung ? 1 : 0
    : diemMotCau;
  ghiChuTungCau[cauHoiHienTai] = ghiChu;
  document.querySelectorAll('input[name="dap-an"], .dap-an-tu-luan, .nut-cham-tu-luan').forEach((control) => {
    control.disabled = true;
  });

  document.getElementById("nut-sau").disabled = false;
  document.getElementById("tien-do").style.width =
    `${((cauHoiHienTai + 1) / boCauHoiHienTai.length) * 100}%`;
  hienThiPhanHoi(cauHoi, luaChon, ghiChu);
  if (dung) {
    phatPhaoHoa();
  }
  phatAmPhanHoi(dung);
}

function hienThiPhanHoi(cauHoi, luaChon, ghiChu = "") {
  const dung = laTraLoiDung(cauHoi, luaChon);
  const cauKhen = ["Não bật chế độ tia chớp! ⚡", "Đỉnh như nóc nhà! 🎉", "Một pha xử lý quá mượt! ✨"];
  const memeDung = [
    "POV: vừa đọc đề đã thấy đáp án 😎",
    "Não hôm nay chạy bằng Wi-Fi 6! 🧠⚡",
    "Thầy cô nhìn bài làm: chuẩn khỏi chỉnh 👏",
    "Main character năng lượng tri thức ✨"
  ];
  const memeSai = [
    "Não đang tải... xem lời giải là bắt sóng lại ngay 🧠💭",
    "Plot twist thôi, câu tiếp theo gỡ điểm liền! 🎬",
    "Sai một câu không sao, thêm một lần nhớ lâu hơn 🌱",
    "Bình tĩnh, chiến thần cũng cần xem gợi ý đôi lúc 😌"
  ];
  const soYDung = cauHoi.loaiCauHoi === "tu-luan-nhieu-y"
    ? cauHoi.parts.filter((y, index) => soSanhDapAnTuLuan(luaChon[index], y.answer)).length
    : 0;
  const dapAnDung = cauHoi.loaiCauHoi === "tu-luan-nhieu-y"
    ? cauHoi.parts.map((y) => `Ý ${y.label}: ${y.answer}. ${y.explanation}`).join(" ")
    : cauHoi.options?.[cauHoi.answer] || cauHoi.speaking;
  const tieuDePhanHoi = cauHoi.loaiCauHoi === "tu-luan-nhieu-y"
    ? `Đạt ${soYDung}/${cauHoi.parts.length} ý. ${dung ? "Hoàn thành tốt!" : "Xem đáp án mẫu để tự đối chiếu."}`
    : dung ? cauKhen[Math.floor(Math.random() * cauKhen.length)] : `Chưa đúng — đáp án đúng là: ${dapAnDung}`;
  const loiGiai = taoThongBao(
    dung ? "phan-hoi-dung" : "phan-hoi-sai",
    tieuDePhanHoi,
    [ghiChu, cauHoi.loaiCauHoi === "tu-luan-nhieu-y" ? dapAnDung : kyNangAnh === "noi" ? "" : cauHoi.explanation]
      .filter(Boolean).join(" ")
  );
  if (dung) {
    const loiKhen = [
      { icon: "🥳", animation: "bat-nhay" },
      { icon: "🤩", animation: "xoay-nhe" },
      { icon: "🎉", animation: "nhoi-len" },
      { icon: "🦄", animation: "bay-len" },
      { icon: "🌟", animation: "xoay-nhe" },
      { icon: "🏆", animation: "bat-nhay" }
    ];
    const danhSachKhen = loiKhen.filter((item) => item.icon !== bieuTuongKhenTruoc);
    const bieuTuongMoi = danhSachKhen[Math.floor(Math.random() * danhSachKhen.length)];
    bieuTuongKhenTruoc = bieuTuongMoi.icon;
    const hinhKhen = document.createElement("span");
    hinhKhen.className = "hinh-khen-thuong";
    hinhKhen.setAttribute("role", "img");
    hinhKhen.setAttribute("aria-label", "Bạn làm tốt lắm");
    hinhKhen.textContent = bieuTuongMoi.icon;
    hinhKhen.classList.add(bieuTuongMoi.animation);
    loiGiai.prepend(hinhKhen);
  } else {
    const loiDongVien = [
      { icon: "💡", animation: "lac-nhe" },
      { icon: "🧩", animation: "lac-nhe" },
      { icon: "🌱", animation: "nhoi-len" },
      { icon: "🤔", animation: "xoay-nhe" }
    ];
    const bieuTuongMoi = loiDongVien[Math.floor(Math.random() * loiDongVien.length)];
    const hinhDongVien = document.createElement("span");
    hinhDongVien.className = "hinh-khen-thuong hinh-khen-sai";
    hinhDongVien.setAttribute("role", "img");
    hinhDongVien.setAttribute("aria-label", "Cố gắng tiếp tục học nhé");
    hinhDongVien.textContent = bieuTuongMoi.icon;
    hinhDongVien.classList.add(bieuTuongMoi.animation);
    loiGiai.prepend(hinhDongVien);
  }
  const meme = document.createElement("p");
  meme.className = `meme-phan-hoi ${dung ? "meme-dung" : "meme-sai"}`;
  meme.textContent = (dung ? memeDung : memeSai)[Math.floor(Math.random() * (dung ? memeDung : memeSai).length)];
  loiGiai.append(meme);
  phanHoiCau.replaceChildren(loiGiai);
  hienCongThuc(phanHoiCau);
}

function phatMauLuyenNoi() {
  const cauHoi = boCauHoiHienTai[cauHoiHienTai];
  if (!("speechSynthesis" in window)) {
    ghiChuAudio.textContent = "Trình duyệt này chưa hỗ trợ phát câu mẫu thành tiếng.";
    daNgheMauLuyenNoi = true;
    document.getElementById("nut-noi").disabled = false;
    capNhatTienTrinhLuyenNoi("noi");
    return;
  }
  if (!cauHoi.speaking) {
    ghiChuAudio.textContent = "Câu này chưa có mẫu luyện nói.";
    return;
  }

  window.speechSynthesis.cancel();
  const mauDoc = new SpeechSynthesisUtterance(cauHoi.speaking);
  mauDoc.lang = "en-US";
  mauDoc.rate = 0.85;
  mauDoc.onstart = () => {
    ghiChuAudio.textContent = "Đang phát câu mẫu. Hãy nghe rồi đọc lại bằng micro.";
    nutNgheMau.disabled = true;
    document.getElementById("nut-noi").disabled = true;
  };
  mauDoc.onend = () => {
    daNgheMauLuyenNoi = true;
    ghiChuAudio.textContent = "Đến lượt bạn: bấm micro và đọc lại câu mẫu.";
    nutNgheMau.disabled = false;
    document.getElementById("nut-noi").disabled = false;
    capNhatTienTrinhLuyenNoi("noi");
  };
  mauDoc.onerror = () => {
    ghiChuAudio.textContent = "Không phát được câu mẫu. Hãy kiểm tra âm lượng hoặc giọng đọc của trình duyệt.";
    nutNgheMau.disabled = false;
    document.getElementById("nut-noi").disabled = !daNgheMauLuyenNoi;
  };
  window.speechSynthesis.speak(mauDoc);
}

function hienDiemLuyenNoi(diem, alignment) {
  const ketQua = document.createElement("section");
  ketQua.className = "ket-qua-phat-am";

  const tieuDe = document.createElement("h3");
  tieuDe.textContent = `Điểm nhận dạng câu đọc: ${diem}/100`;
  const trangThai = document.createElement("p");
  trangThai.className = "ghi-chu-cham-doc";
  trangThai.textContent = "Điểm được tính dựa trên độ khớp của câu đọc với câu mẫu.";
  const thanhDiem = document.createElement("progress");
  thanhDiem.className = "thanh-diem-phat-am";
  thanhDiem.max = 100;
  thanhDiem.value = diem;
  thanhDiem.setAttribute("aria-label", `Điểm nhận dạng câu đọc ${diem} trên 100`);
  const chuGiai = document.createElement("p");
  chuGiai.className = "chu-giai-so-sanh";
  chuGiai.textContent = "Từ đúng màu xanh · từ sai hoặc thiếu màu đỏ";
  const soSanh = document.createElement("div");
  soSanh.className = "so-sanh-cau-doc";

  alignment.forEach((capTu) => {
    const cap = document.createElement("div");
    cap.className = "cap-tu-doc";
    const tuMau = document.createElement("span");
    tuMau.className = `tu-so-sanh ${capTu.dung ? "tu-dung" : "tu-sai"}`;
    tuMau.textContent = capTu.tuMau || "—";
    tuMau.setAttribute("aria-label", capTu.tuMau ? `Câu mẫu: ${capTu.tuMau}` : "Không có từ tương ứng trong câu mẫu");
    const tuDoc = document.createElement("span");
    tuDoc.className = `tu-so-sanh ${capTu.dung ? "tu-dung" : "tu-sai"}`;
    tuDoc.textContent = capTu.tuNghe || "—";
    tuDoc.setAttribute("aria-label", capTu.tuNghe ? `Bạn đọc: ${capTu.tuNghe}` : "Chưa đọc được từ này");
    cap.append(tuMau, tuDoc);
    soSanh.append(cap);
  });

  ketQua.append(tieuDe, trangThai, thanhDiem, chuGiai, soSanh);
  phanHoiNoi.replaceChildren(ketQua);
}

function hienKetQuaChamGemini(result, cauMau) {
  const ketQua = document.createElement("section");
  ketQua.className = `ket-qua-phat-am${result.assessmentMode === "transcript" ? " ket-qua-phat-am--transcript" : ""}`;

  const tieuDe = document.createElement("h3");
  const isTranscriptAssessment = result.assessmentMode === "transcript";
  tieuDe.textContent = isTranscriptAssessment
    ? `Điểm transcript (độ khớp câu): ${result.score}/100`
    : `Điểm phát âm AI: ${result.score}/100`;
  const trangThai = document.createElement("p");
  trangThai.className = "ghi-chu-cham-doc";
  trangThai.textContent = isTranscriptAssessment
    ? "Gemini không chấm được âm thanh trong lượt này. Điểm chỉ dựa trên transcript để đối chiếu câu và ngữ pháp; không đánh giá phát âm, độ rõ hoặc nhịp điệu."
    : "Gemini đã nghe bản ghi âm và so sánh với câu mẫu. Điểm số mang tính tham khảo để luyện tập.";
  const thanhDiem = document.createElement("progress");
  thanhDiem.className = "thanh-diem-phat-am";
  thanhDiem.max = 100;
  thanhDiem.value = result.score;
  thanhDiem.setAttribute(
    "aria-label",
    `${isTranscriptAssessment ? "Điểm transcript" : "Điểm phát âm AI"} ${result.score} trên 100`
  );

  const chiTiet = document.createElement("div");
  chiTiet.className = "diem-ai-chi-tiet";
  const scoreDetails = isTranscriptAssessment
    ? [["Độ khớp câu / ngữ pháp", result.grammarScore]]
    : [
      ["Phát âm", result.pronunciation],
      ["Độ rõ", result.clarity],
      ["Nhịp điệu", result.rhythm]
    ];
  scoreDetails.forEach(([label, score]) => {
    const muc = document.createElement("div");
    muc.className = `diem-ai-muc ${score >= 80 ? "diem-tot" : score >= 60 ? "diem-on" : "diem-can-luyen"}`;
    const tenMuc = document.createElement("span");
    tenMuc.textContent = label;
    const diemMuc = document.createElement("strong");
    diemMuc.textContent = `${score}/100`;
    const thanhMuc = document.createElement("div");
    thanhMuc.className = "diem-ai-thanh";
    thanhMuc.setAttribute("role", "progressbar");
    thanhMuc.setAttribute("aria-label", `${label}: ${score} trên 100`);
    thanhMuc.setAttribute("aria-valuemin", "0");
    thanhMuc.setAttribute("aria-valuemax", "100");
    thanhMuc.setAttribute("aria-valuenow", String(score));
    const mucDat = document.createElement("i");
    mucDat.style.width = "0";
    window.requestAnimationFrame(() => {
      mucDat.style.width = `${score}%`;
    });
    thanhMuc.append(mucDat);
    muc.append(tenMuc, diemMuc, thanhMuc);
    chiTiet.append(muc);
  });

  const banGhi = document.createElement("p");
  banGhi.className = "loi-khuyen-ai";
  banGhi.textContent = `AI nghe được: ${result.transcript || "Chưa nhận diện được lời nói."}`;
  const nhanXet = document.createElement("p");
  nhanXet.className = "loi-khuyen-ai";
  nhanXet.textContent = result.feedback;
  const loiKhuyen = document.createElement("p");
  loiKhuyen.className = "loi-khuyen-ai";
  loiKhuyen.textContent = `Cách luyện tiếp: ${result.practiceTip}`;
  ketQua.append(tieuDe, trangThai, thanhDiem, chiTiet, banGhi, nhanXet, loiKhuyen);

  if (result.wordIssues.length) {
    const tieuDeTu = document.createElement("h4");
    tieuDeTu.textContent = "Từ cần luyện thêm";
    const danhSachTu = document.createElement("div");
    result.wordIssues.forEach((item) => {
      const loiDoc = document.createElement("p");
      loiDoc.className = "loi-doc-ai";
      loiDoc.textContent = `${item.word}${item.heardAs ? ` (AI nghe: “${item.heardAs}”)` : ""}: ${item.tip}`;
      danhSachTu.append(loiDoc);
    });
    ketQua.append(tieuDeTu, danhSachTu);
  }

  const ketQuaTu = chamDoKhopCauDoc(cauMau, result.transcript);
  const chuGiai = document.createElement("p");
  chuGiai.className = "chu-giai-so-sanh";
  chuGiai.textContent = "Đối chiếu câu mẫu với phần AI nhận dạng: xanh là khớp, đỏ là khác hoặc thiếu.";
  const soSanh = document.createElement("div");
  soSanh.className = "so-sanh-cau-doc";
  ketQuaTu.alignment.forEach((capTu) => {
    const cap = document.createElement("div");
    cap.className = "cap-tu-doc";
    const tuMau = document.createElement("span");
    tuMau.className = `tu-so-sanh ${capTu.dung ? "tu-dung" : "tu-sai"}`;
    tuMau.textContent = capTu.tuMau || "—";
    const tuNghe = document.createElement("span");
    tuNghe.className = `tu-so-sanh ${capTu.dung ? "tu-dung" : "tu-sai"}`;
    tuNghe.textContent = capTu.tuNghe || "—";
    cap.append(tuMau, tuNghe);
    soSanh.append(cap);
  });
  ketQua.append(chuGiai, soSanh);
  phanHoiNoi.replaceChildren(ketQua);
}

function docBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        reject(new Error("Không đọc được dữ liệu bản ghi âm."));
        return;
      }
      const base64 = reader.result.split(",")[1];
      if (!base64) {
        reject(new Error("Bản ghi âm không có dữ liệu để gửi."));
        return;
      }
      resolve(base64);
    };
    reader.onerror = () => reject(reader.error || new Error("Không đọc được dữ liệu bản ghi âm."));
    reader.readAsDataURL(blob);
  });
}

async function chuyenSangWav16k(blob) {
  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextConstructor) {
    throw new Error("Trình duyệt không hỗ trợ xử lý âm thanh. Hãy dùng Chrome hoặc Edge mới nhất.");
  }

  const audioContext = new AudioContextConstructor();
  try {
    const audio = await audioContext.decodeAudioData(await blob.arrayBuffer());
    const sampleRate = 16000;
    const sampleCount = Math.ceil(audio.length * sampleRate / audio.sampleRate);
    const dataSize = sampleCount * 2;
    const wavBuffer = new ArrayBuffer(44 + dataSize);
    const view = new DataView(wavBuffer);
    const writeText = (offset, text) => {
      for (let index = 0; index < text.length; index += 1) {
        view.setUint8(offset + index, text.charCodeAt(index));
      }
    };

    writeText(0, "RIFF");
    view.setUint32(4, 36 + dataSize, true);
    writeText(8, "WAVE");
    writeText(12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeText(36, "data");
    view.setUint32(40, dataSize, true);

    const channels = Array.from({ length: audio.numberOfChannels }, (_, index) =>
      audio.getChannelData(index)
    );
    for (let index = 0; index < sampleCount; index += 1) {
      const sourcePosition = index * audio.sampleRate / sampleRate;
      const sourceIndex = Math.floor(sourcePosition);
      const fraction = sourcePosition - sourceIndex;
      let sample = 0;
      channels.forEach((channel) => {
        const current = channel[Math.min(sourceIndex, channel.length - 1)] || 0;
        const next = channel[Math.min(sourceIndex + 1, channel.length - 1)] || 0;
        sample += current + (next - current) * fraction;
      });
      sample /= channels.length || 1;
      const clipped = Math.max(-1, Math.min(1, sample));
      view.setInt16(44 + index * 2, clipped < 0 ? clipped * 0x8000 : clipped * 0x7fff, true);
    }

    return new Blob([wavBuffer], { type: "audio/wav" });
  } finally {
    await audioContext.close();
  }
}

async function chamDiemPhatAmGemini(blob, cauMau, chiSoCau, maPhien) {
  const user = firebaseAuth?.currentUser;
  if (!user) throw new Error("Hãy đăng nhập để sử dụng tính năng chấm phát âm.");
  const audioWav = await chuyenSangWav16k(blob);
  const base64Audio = await docBase64(audioWav);
  const idToken = await user.getIdToken();
  const response = await fetch("/api/score-pronunciation", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${idToken}`
    },
    body: JSON.stringify({
      referenceText: cauMau,
      audio: base64Audio,
      mimeType: audioWav.type
    })
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const errorMessage = response.status === 405
      ? "Máy chủ hiện tại không hỗ trợ API chấm phát âm (HTTP 405). Hãy triển khai ứng dụng trên Vercel; Live Server và GitHub Pages không chạy được API này."
      : response.status === 404
        ? "Chưa tìm thấy dịch vụ chấm phát âm. Hãy chạy ứng dụng bằng Vercel hoặc triển khai lên Vercel."
        : response.status === 429
          ? "Bạn đã gửi quá nhiều yêu cầu. Hãy đợi một chút rồi thử lại."
          : payload.error || `Không chấm được phát âm (HTTP ${response.status}).`;
    throw new Error(errorMessage);
  }

  const result = payload?.result;
  if (!result || typeof result !== "object") {
    throw new Error("Máy chủ chấm phát âm trả về dữ liệu không hợp lệ. Hãy thử lại.");
  }

  const laDiemHopLe = (score) => Number.isInteger(score) && score >= 0 && score <= 100;
  const laDanhGiaTranscript = result.assessmentMode === "transcript";
  const diemChiTietHopLe = laDanhGiaTranscript
    ? result.pronunciation === null && result.clarity === null && result.rhythm === null
      && laDiemHopLe(result.grammarScore)
    : result.assessmentMode === "audio" && laDiemHopLe(result.pronunciation)
      && laDiemHopLe(result.clarity) && laDiemHopLe(result.rhythm)
      && result.grammarScore === null;
  if (!laDiemHopLe(result.score) || !diemChiTietHopLe
    || typeof result.transcript !== "string" || typeof result.feedback !== "string"
    || typeof result.practiceTip !== "string" || !Array.isArray(result.wordIssues)
    || !result.wordIssues.every((item) => typeof item.word === "string"
      && typeof item.heardAs === "string" && typeof item.tip === "string")) {
    throw new Error("Gemini trả về dữ liệu chấm không hợp lệ. Hãy thử lại.");
  }

  if (maPhien !== phienLuyenNoi || chiSoCau !== cauHoiHienTai || kyNangAnh !== "noi") return;
  capNhatTienTrinhLuyenNoi("ai", true);
  hienKetQuaChamGemini(result, boCauHoiHienTai[chiSoCau].speaking);
  loiDocTungCau[chiSoCau] = result.transcript;
  const tuCanLuyen = result.wordIssues.map((item) =>
    `${item.word}${item.heardAs ? ` → ${item.heardAs}` : ""}`
  );
  const moTaDiem = laDanhGiaTranscript
    ? `Điểm transcript (độ khớp câu): ${result.score}/100.`
    : `Điểm phát âm AI: ${result.score}/100.`;
  const ghiChu = `${moTaDiem} ${result.feedback} ${result.practiceTip}`
    + (tuCanLuyen.length ? ` Từ cần luyện: ${tuCanLuyen.join(", ")}.` : "");
  ghiChuAudio.textContent = laDanhGiaTranscript
    ? `AI đã chấm transcript: ${result.score}/100 (không có điểm phát âm). Bấm “Câu tiếp theo” để tiếp tục.`
    : `Gemini đã chấm xong: ${result.score}/100. Bấm “Câu tiếp theo” để tiếp tục.`;
  traLoi(result.score >= 70 ? boCauHoiHienTai[chiSoCau].answer : -1, ghiChu, result.score / 100);
}

function batDauGhiAmLuyenNoi() {
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
    ghiChuAudio.textContent = "Trình duyệt chưa hỗ trợ ghi âm. Hãy dùng Chrome hoặc Edge mới nhất trên HTTPS hoặc localhost.";
    return;
  }
  if (boGhiAmLuyenNoi) return;

  const cauHoi = boCauHoiHienTai[cauHoiHienTai];
  const chiSoCau = cauHoiHienTai;
  const maPhien = phienLuyenNoi;
  if (!cauHoi?.speaking) {
    ghiChuAudio.textContent = "Câu này chưa có mẫu luyện nói.";
    return;
  }

  navigator.mediaDevices.getUserMedia({ audio: true }).then((stream) => {
    if (maPhien !== phienLuyenNoi || kyNangAnh !== "noi") {
      stream.getTracks().forEach((track) => track.stop());
      return;
    }
    const cacDinhDang = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
    const mimeType = cacDinhDang.find((type) => MediaRecorder.isTypeSupported(type));
    try {
      boGhiAmLuyenNoi = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);
    } catch (error) {
      stream.getTracks().forEach((track) => track.stop());
      throw error;
    }

    luongGhiAmLuyenNoi = stream;
    cacPhanGhiAmLuyenNoi = [];
    boGhiAmBiHuy = false;
    const recorder = boGhiAmLuyenNoi;
    recorder.ondataavailable = (event) => {
      if (event.data.size) cacPhanGhiAmLuyenNoi.push(event.data);
    };
    recorder.onerror = (event) => {
      console.error("Lỗi khi ghi âm luyện nói:", event.error);
      boGhiAmBiHuy = true;
      ghiChuAudio.textContent = "Ghi âm gặp lỗi. Hãy kiểm tra micro và thử lại.";
      if (recorder.state === "recording") recorder.stop();
    };
    recorder.onstop = async () => {
      clearTimeout(boDemGhiAmLuyenNoi);
      const blob = new Blob(cacPhanGhiAmLuyenNoi, { type: recorder.mimeType });
      const biHuy = boGhiAmBiHuy;
      luongGhiAmLuyenNoi?.getTracks().forEach((track) => track.stop());
      luongGhiAmLuyenNoi = null;
      boGhiAmLuyenNoi = null;
      cacPhanGhiAmLuyenNoi = [];
      nutNoi.textContent = "🎙 Ghi âm chấm AI";
      nutNoi.setAttribute("aria-pressed", "false");
      waveAmThanh.classList.add("an");
      nutNgheMau.disabled = false;
      phanHoiNoi.replaceChildren();

      if (biHuy) {
        nutNoi.disabled = false;
        capNhatTienTrinhLuyenNoi("noi");
        return;
      }
      if (!blob.size) {
        nutNoi.disabled = false;
        capNhatTienTrinhLuyenNoi("noi");
        ghiChuAudio.textContent = "Không thu được âm thanh. Hãy kiểm tra micro rồi ghi âm lại.";
        return;
      }
      if (blob.size > 2.8 * 1024 * 1024) {
        nutNoi.disabled = false;
        capNhatTienTrinhLuyenNoi("noi");
        ghiChuAudio.textContent = "Bản ghi vượt quá giới hạn gửi an toàn. Hãy đọc câu ngắn hơn rồi thử lại.";
        return;
      }

      capNhatTienTrinhLuyenNoi("ai");
      ghiChuAudio.textContent = "Đang gửi âm thanh tới Gemini để chấm phát âm...";
      nutNoi.disabled = true;
      nutNoi.textContent = "⏳ Đang chấm phát âm...";
      nutNgheMau.disabled = true;
      phanHoiNoi.replaceChildren(taoThongBao(
        "ket-qua-phat-am dang-cham-ai",
        "Gemini đang phân tích bản ghi...",
        "Hệ thống sẽ tự thử model và key dự phòng nếu dịch vụ bận. Bạn cứ chờ kết quả ở đây nhé."
      ));
      try {
        await chamDiemPhatAmGemini(blob, cauHoi.speaking, chiSoCau, maPhien);
      } catch (error) {
        if (maPhien !== phienLuyenNoi || chiSoCau !== cauHoiHienTai || kyNangAnh !== "noi") return;
        console.error("Không chấm được phát âm bằng Gemini:", error);
        capNhatTienTrinhLuyenNoi("noi");
        ghiChuAudio.textContent = error instanceof Error
          ? error.message
          : `Không chấm được phát âm: ${String(error)}`;
      } finally {
        nutNoi.disabled = !daNgheMauLuyenNoi || daTraLoiCau;
        nutNoi.textContent = daTraLoiCau
          ? "✅ Đã chấm xong"
          : "🎙 Ghi âm chấm AI";
        nutNoi.setAttribute("aria-pressed", "false");
        nutNgheMau.disabled = false;
      }
    };

    try {
      recorder.start();
      phatAmTuongTac("bat-dau");
      nutNoi.disabled = false;
      nutNoi.textContent = "⏹ Dừng ghi âm";
      nutNoi.setAttribute("aria-pressed", "true");
      waveAmThanh.classList.remove("an");
      nutNgheMau.disabled = true;
      document.getElementById("nut-sau").disabled = true;
      ghiChuAudio.textContent = "Đang ghi âm. Đọc câu mẫu rõ ràng, sau đó bấm “Dừng ghi âm”.";
      phanHoiNoi.replaceChildren(taoThongBao(
        "phan-hoi-dang-ghi-am",
        "Đang ghi âm...",
        "Âm thanh sẽ chỉ được gửi tới Gemini khi bạn dừng ghi âm."
      ));
      boDemGhiAmLuyenNoi = setTimeout(() => {
        if (recorder.state === "recording") recorder.stop();
      }, 45000);
    } catch (error) {
      console.error("Không thể bắt đầu ghi âm:", error);
      stream.getTracks().forEach((track) => track.stop());
      luongGhiAmLuyenNoi = null;
      boGhiAmLuyenNoi = null;
      nutNoi.disabled = false;
      nutNoi.textContent = "🎙 Ghi âm chấm AI";
      nutNoi.setAttribute("aria-pressed", "false");
      waveAmThanh.classList.add("an");
      nutNgheMau.disabled = false;
      ghiChuAudio.textContent = "Không thể bắt đầu ghi âm. Hãy kiểm tra quyền micro và thử lại.";
    }
  }).catch((error) => {
    if (maPhien !== phienLuyenNoi || kyNangAnh !== "noi") return;
    console.error("Không truy cập được micro:", error);
    ghiChuAudio.textContent = error.name === "NotAllowedError"
      ? "Bạn chưa cấp quyền micro. Hãy cho phép truy cập micro trong trình duyệt."
      : `Không mở được micro: ${error.message || error.name}.`;
  });
}

function dungGhiAmLuyenNoi() {
  if (boGhiAmLuyenNoi?.state === "recording") {
    phatAmTuongTac("dung");
    clearTimeout(boDemGhiAmLuyenNoi);
    ghiChuAudio.textContent = "Đang dừng ghi âm và chuẩn bị chấm...";
    capNhatTienTrinhLuyenNoi("ai");
    nutNoi.disabled = true;
    nutNoi.textContent = "⏳ Đang xử lý bản ghi...";
    try {
      boGhiAmLuyenNoi.stop();
    } catch (error) {
      console.error("Không thể dừng ghi âm:", error);
      nutNoi.disabled = false;
      nutNoi.textContent = "⏹ Dừng ghi âm";
      ghiChuAudio.textContent = "Không dừng được bản ghi. Hãy thử bấm dừng lại.";
    }
  }
}

function huyGhiAmLuyenNoi() {
  clearTimeout(boDemGhiAmLuyenNoi);
  if (boGhiAmLuyenNoi?.state === "recording") {
    boGhiAmBiHuy = true;
    boGhiAmLuyenNoi.stop();
    return;
  }
  luongGhiAmLuyenNoi?.getTracks().forEach((track) => track.stop());
  luongGhiAmLuyenNoi = null;
  boGhiAmLuyenNoi = null;
}

function xuLyNutGhiAmLuyenNoi() {
  if (boGhiAmLuyenNoi?.state === "recording") {
    dungGhiAmLuyenNoi();
    return;
  }
  batDauGhiAmLuyenNoi();
}

function chamDoKhopCauDoc(cauMau, loiDoc) {
  const tachTu = (text) => text.toLowerCase()
    .replace(/[^a-z0-9\s']/g, "")
    .split(/\s+/)
    .filter(Boolean);
  const tuMau = tachTu(cauMau);
  const tuNghe = tachTu(loiDoc);
  const bang = Array.from({ length: tuMau.length + 1 }, () => Array(tuNghe.length + 1).fill(0));

  for (let i = 0; i <= tuMau.length; i += 1) bang[i][0] = i;
  for (let j = 0; j <= tuNghe.length; j += 1) bang[0][j] = j;
  for (let i = 1; i <= tuMau.length; i += 1) {
    for (let j = 1; j <= tuNghe.length; j += 1) {
      const chiPhiThay = tuMau[i - 1] === tuNghe[j - 1] ? 0 : 1;
      bang[i][j] = Math.min(
        bang[i - 1][j] + 1,
        bang[i][j - 1] + 1,
        bang[i - 1][j - 1] + chiPhiThay
      );
    }
  }

  let i = tuMau.length;
  let j = tuNghe.length;
  let tuDung = 0;
  const tuCanLuyen = [];
  const alignment = [];
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && tuMau[i - 1] === tuNghe[j - 1]) {
      tuDung += 1;
      alignment.unshift({ tuMau: tuMau[i - 1], tuNghe: tuNghe[j - 1], dung: true });
      i -= 1;
      j -= 1;
    } else if (i > 0 && j > 0 && bang[i][j] === bang[i - 1][j - 1] + 1) {
      tuCanLuyen.unshift(`${tuMau[i - 1]} → ${tuNghe[j - 1]}`);
      alignment.unshift({ tuMau: tuMau[i - 1], tuNghe: tuNghe[j - 1], dung: false });
      i -= 1;
      j -= 1;
    } else if (i > 0 && bang[i][j] === bang[i - 1][j] + 1) {
      tuCanLuyen.unshift(`${tuMau[i - 1]} (chưa nghe rõ)`);
      alignment.unshift({ tuMau: tuMau[i - 1], tuNghe: "", dung: false });
      i -= 1;
    } else {
      tuCanLuyen.unshift(`thừa “${tuNghe[j - 1]}”`);
      alignment.unshift({ tuMau: "", tuNghe: tuNghe[j - 1], dung: false });
      j -= 1;
    }
  }

  const soTuSoSanh = Math.max(tuMau.length, tuNghe.length);
  const score = soTuSoSanh ? Math.round((1 - bang[tuMau.length][tuNghe.length] / soTuSoSanh) * 100) : 0;
  return { score, tuDung, tongTu: tuMau.length, tuCanLuyen, alignment };
}

function batDauLuyenNoi() {
  const Recognition = window.webkitSpeechRecognition || window.SpeechRecognition;
  const cauHoi = boCauHoiHienTai[cauHoiHienTai];
  if (!Recognition) {
    ghiChuAudio.textContent = "Trình duyệt chưa hỗ trợ nhận dạng giọng nói. Hãy dùng Chrome hoặc Edge mới nhất.";
    return;
  }
  if (!cauHoi.speaking) {
    ghiChuAudio.textContent = "Câu này chưa có mẫu luyện nói.";
    return;
  }

  if (nhanDangGiongNoi) nhanDangGiongNoi.abort();
  nhanDangGiongNoi = new Recognition();
  nhanDangGiongNoi.lang = "en-US";
  nhanDangGiongNoi.interimResults = false;
  nhanDangGiongNoi.maxAlternatives = 1;
  ghiChuAudio.textContent = "Đang nghe bạn đọc. Hãy nói rõ và đọc hết câu tiếng Anh.";
  document.getElementById("nut-noi").disabled = true;
  nutNgheMau.disabled = true;
  phanHoiNoi.replaceChildren(taoThongBao("phan-hoi-dung", "Đang nghe...", "Đọc xong sẽ hiện điểm độ khớp câu đọc trên thang 100 và phần Chrome nhận dạng được."));

  nhanDangGiongNoi.onresult = (event) => {
    const ketQua = event.results[0]?.[0];
    if (!ketQua || !ketQua.transcript.trim()) {
      ghiChuAudio.textContent = "Chrome chưa nghe rõ câu đọc. Hãy thử lại ở nơi yên tĩnh và nói gần micro hơn.";
      return;
    }
    const heard = ketQua.transcript;
    const ketQuaCham = chamDoKhopCauDoc(cauHoi.speaking, heard);
    const { score, tuCanLuyen, alignment } = ketQuaCham;
    loiDocTungCau[cauHoiHienTai] = heard;
    hienDiemLuyenNoi(score, alignment);
    const nhanXetTu = tuCanLuyen.length
      ? `Từ cần luyện thêm: ${tuCanLuyen.join(", ")}.`
      : "Chrome nhận dạng đủ các từ trong câu mẫu.";
    const ghiChu = `Điểm câu đọc: ${score}/100. ${nhanXetTu}`;
    ghiChuAudio.textContent = `Đã chấm xong: ${score}/100. Bấm “Câu tiếp theo” để tiếp tục.`;
    traLoi(score >= 70 ? cauHoi.answer : -1, ghiChu, score / 100);
  };
  nhanDangGiongNoi.onerror = (event) => {
    ghiChuAudio.textContent = event.error === "not-allowed"
      ? "Bạn chưa cấp quyền dùng micro. Hãy mở trang qua HTTPS hoặc localhost, dùng Chrome và cho phép truy cập micro."
      : `Không nhận dạng được giọng nói (${event.error}). Hãy thử lại.`;
  };
  nhanDangGiongNoi.onend = () => {
    document.getElementById("nut-noi").disabled = false;
    nutNgheMau.disabled = false;
    nhanDangGiongNoi = null;
  };
  try {
    nhanDangGiongNoi.start();
  } catch (error) {
    console.error("Không thể bắt đầu nhận dạng giọng nói:", error);
    ghiChuAudio.textContent = "Không thể bật micro. Hãy thử lại trên Chrome qua HTTPS hoặc localhost.";
    document.getElementById("nut-noi").disabled = false;
    nutNgheMau.disabled = false;
    nhanDangGiongNoi = null;
  }
}

function doiCau(huong) {
  if (huong > 0 && window.studyMapApp?.isLearningLocked()) {
    window.studyMapFeatures?.showHeartRecovery();
    return;
  }
  if (huong > 0 && cauHoiHienTai < boCauHoiHienTai.length - 1) {
    cauHoiHienTai += 1;
    hienThiCauHoi();
  } else if (huong > 0) {
    nopBai(false);
  }
}

function taoPhanTich() {
  const diemTheoChuDe = new Map();
  boCauHoiHienTai.forEach((cauHoi, index) => {
    const thongKe = diemTheoChuDe.get(cauHoi.topic) || { dung: 0, tong: 0, diem: 0, yDung: 0, yTong: 0 };
    thongKe.tong += 1;
    if (laTraLoiDung(cauHoi, dapAnDaChon[index])) thongKe.dung += 1;
    if (cauHoi.loaiCauHoi === "tu-luan-nhieu-y") {
      thongKe.yTong += cauHoi.parts.length;
      thongKe.yDung += cauHoi.parts.filter((y, partIndex) =>
        soSanhDapAnTuLuan(dapAnDaChon[index]?.[partIndex], y.answer)).length;
    }
    thongKe.diem += diemTungCau[index] || 0;
    diemTheoChuDe.set(cauHoi.topic, thongKe);
  });

  return [...diemTheoChuDe.entries()]
    .map(([topic, thongKe]) => ({ topic, ...thongKe, tiLe: thongKe.diem / thongKe.tong }))
    .sort((a, b) => a.tiLe - b.tiLe);
}

function batDauBoTro(topic) {
  if (window.studyMapApp?.isLearningLocked()) {
    window.studyMapFeatures?.showHeartRecovery();
    return;
  }
  const bank = nganHangMonDangChon.filter((cauHoi) =>
    monDangChon !== "anh" || cauHoi.skill === kyNangAnh
  );
  const supplementaryBank = monDangChon === "toan"
    ? [...moRongToan(khoiDangChon), ...moRongBoTroToan(khoiDangChon, topic)]
    : monDangChon === "khtn"
      ? (phanMonKHTNDangChon === "ly"
        ? moRongKHTN(khoiDangChon)
        : moRongKHTNBoMon(khoiDangChon, phanMonKHTNDangChon))
      : moRongTiengAnh(kyNangAnh);
  const nganHangKhongTrung = [...new Map(
    [...bank, ...supplementaryBank].map((cauHoi) => [cauHoi.question, cauHoi])
  ).values()];
  const cauTheoChuDe = nganHangKhongTrung.filter((cauHoi) => cauHoi.topic === topic);
  if (cauTheoChuDe.length === 0) {
    window.alert("Chưa có câu hỏi bổ trợ cho phần này.");
    return;
  }

  const boCauHoiChon = xaoTron(cauTheoChuDe).slice(0, 30);

  dangBoTro = true;
  dangLuyenTheoLoTrinh = false;
  boCauHoiHienTai = taoDeHonHop(boCauHoiChon, boCauHoiChon.length, Math.min(6, boCauHoiChon.length));
  const tenMonHienThi = monDangChon === "khtn"
    ? `KHTN · ${tenPhanMonKHTN[phanMonKHTNDangChon]}`
    : tenMon[monDangChon];
  khoiTaoBaiThi(`${tenMonHienThi} · Lớp ${khoiDangChon} · Bổ trợ: ${topic}`);
}

function nopBai(hetGio) {
  if (daNopBai) return;
  daNopBai = true;
  phienLuyenNoi += 1;
  huyGhiAmLuyenNoi();
  clearInterval(boDemThoiGian);
  const dung = dapAnDaChon.reduce(
    (tong, dapAn, index) => tong + (laTraLoiDung(boCauHoiHienTai[index], dapAn) ? 1 : 0),
    0
  );
  if (dangHoiTim) {
    dangHoiTim = false;
    if (dung >= 5) {
      const state = readChuoiHoc();
      state.hearts = Math.min(5, state.hearts + 1);
      saveChuoiHoc(state);
      renderChuoiHoc(state);
      popupChuoi("Bạn đã hồi lại 1 tim!", "Cảm ơn bạn đã kiên trì luyện tập. Bạn có thể tiếp tục ôn bài khi sẵn sàng.", "NỖ LỰC ĐÁNG KHEN");
      taoPhaoHoa();
    } else {
      popupChuoi("Mình thử lại nhé!", "Đúng ít nhất 5 câu trong bài luyện tập để nhận lại 1 tim. Bạn có thể chọn môn khác.", "LUYỆN TẬP NHẸ NHÀNG");
    }
  }
  const tongY = boCauHoiHienTai.reduce((tong, cauHoi) =>
    tong + (cauHoi.loaiCauHoi === "tu-luan-nhieu-y" ? cauHoi.parts.length : 0), 0);
  const yDung = boCauHoiHienTai.reduce((tong, cauHoi, index) =>
    tong + (cauHoi.loaiCauHoi === "tu-luan-nhieu-y"
      ? cauHoi.parts.filter((y, partIndex) => soSanhDapAnTuLuan(dapAnDaChon[index]?.[partIndex], y.answer)).length
      : 0), 0);
  const tongDiem = diemTungCau.reduce((tong, diemCau) => tong + (diemCau || 0), 0);
  const diem = boCauHoiHienTai.length ? (tongDiem / boCauHoiHienTai.length) * 10 : 0;
  const phanTich = taoPhanTich();
  const danhSachYeu = phanTich.filter((item) => item.tiLe < 1).slice(0, 3);
  luuBaiLam(dung, diem, phanTich);
  if (window.capNhatChuoiHoc) window.capNhatChuoiHoc();

  danhSachDapAn.replaceChildren();
  phanHoiCau.replaceChildren();
  phanHoiNoi.replaceChildren();
  const ketQua = document.createElement("section");
  ketQua.className = "ket-qua";
  const tieuDe = document.createElement("h3");
  tieuDe.textContent = hetGio ? "Đã hết giờ!" : "Hoàn thành bài luyện tập!";
  const diemThi = document.createElement("p");
  const ketQuaChiTiet = tongY
    ? `${yDung}/${tongY} ý đúng · ${dung}/${boCauHoiHienTai.length} bài đạt đủ ý`
    : `${dung}/${boCauHoiHienTai.length} câu đúng`;
  diemThi.textContent = `Kết quả: ${ketQuaChiTiet} · ${diem.toFixed(1)}/10 điểm.`;
  const ghiChu = document.createElement("p");
  ghiChu.textContent = "Phân tích tự động tại trình duyệt dựa trên câu trả lời của bài này; chưa kết nối mô hình AI bên ngoài.";
  ketQua.append(tieuDe, diemThi, ghiChu);
  danhSachDapAn.append(ketQua);

  const tieuDePhanTich = document.createElement("h3");
  tieuDePhanTich.className = "tieu-de-phan-tich";
  tieuDePhanTich.textContent = "📊 Phân tích theo chủ đề";
  danhSachDapAn.append(tieuDePhanTich);

  phanTich.forEach((item) => {
    const hang = document.createElement("p");
    hang.className = item.tiLe < 1 ? "hang-chu-de chu-de-yeu" : "hang-chu-de";
    const ketQuaChuDe = item.yTong
      ? `${item.yDung}/${item.yTong} ý đúng`
      : `${item.dung}/${item.tong} câu đúng`;
    hang.textContent = `${item.topic}: ${ketQuaChuDe} · mức đạt ${Math.round(item.tiLe * 100)}%`;
    danhSachDapAn.append(hang);
  });

  if (danhSachYeu.length) {
    const goiY = document.createElement("div");
    goiY.className = "goi-y-bo-tro";
    const moTa = document.createElement("p");
    moTa.textContent = "Nên ôn lại các phần này. Chọn một chủ đề để làm bộ câu hỏi bổ trợ:";
    goiY.append(moTa);
    danhSachYeu.forEach((item) => {
      const nut = document.createElement("button");
      nut.type = "button";
      nut.className = "nut-phu";
      nut.textContent = `Ôn ${item.topic}`;
      nut.addEventListener("click", () => batDauBoTro(item.topic));
      goiY.append(nut);
    });
    danhSachDapAn.append(goiY);
  } else {
    danhSachDapAn.append(taoThongBao("phan-hoi-dung", "Rất tốt!", "Bạn trả lời đúng tất cả câu trong bài này."));
  }

  boCauHoiHienTai.forEach((cauHoi, index) => {
    const dungCau = laTraLoiDung(cauHoi, dapAnDaChon[index]);
    const dapAnDung = cauHoi.loaiCauHoi === "tu-luan-nhieu-y"
      ? cauHoi.parts.map((y) => `Ý ${y.label}: ${y.answer}`).join("; ")
      : cauHoi.options?.[cauHoi.answer] || cauHoi.speaking;
    const dapAnNguoiHoc = cauHoi.loaiCauHoi === "tu-luan-nhieu-y"
      ? `Bạn ghi: ${cauHoi.parts.map((y, partIndex) => `${y.label}: ${dapAnDaChon[index]?.[partIndex] || "—"}`).join("; ")}. `
      : cauHoi.loaiCauHoi === "dien-dap-an"
        ? `Bạn ghi: ${dapAnDaChon[index] || "Chưa trả lời"}. `
        : "";
    const loiGiai = cauHoi.loaiCauHoi === "tu-luan-nhieu-y"
      ? cauHoi.parts.map((y) => `Ý ${y.label}: ${y.explanation}`).join(" ")
      : cauHoi.explanation;
    const trangThaiCau = cauHoi.loaiCauHoi === "tu-luan-nhieu-y"
      ? `${cauHoi.parts.filter((y, partIndex) => soSanhDapAnTuLuan(dapAnDaChon[index]?.[partIndex], y.answer)).length}/${cauHoi.parts.length} ý đúng`
      : dungCau ? "Đạt" : "Cần luyện thêm";
    const diemPhatAm = kyNangAnh === "noi" && diemTungCau[index] !== null
      ? `${ghiChuTungCau[index].startsWith("Điểm phát âm AI:")
        ? "Điểm phát âm AI"
        : "Điểm khớp câu (chấm cũ)"}: ${Math.round(diemTungCau[index] * 100)}/100. `
      : "";
    const review = taoThongBao(
      dungCau ? "phan-hoi-dung" : "phan-hoi-sai",
      `${dangDeDangChon === "hsg" ? "Bài" : "Câu"} ${index + 1} · ${cauHoi.topic} · ${trangThaiCau}`,
      `${diemPhatAm}${dapAnNguoiHoc}${ghiChuTungCau[index]} Đáp án mẫu: ${dapAnDung}. ${kyNangAnh === "noi" ? "" : loiGiai}`
    );
    danhSachDapAn.append(review);
  });

  document.getElementById("cau-so").textContent = "Kết quả và bài bổ trợ";
  document.getElementById("de-bai").textContent = "";
  document.getElementById("tien-do").style.width = "100%";
  document.getElementById("nut-sau").classList.add("an");
  document.getElementById("nut-nghe").classList.add("an");
  nutNoi.classList.add("an");
  nutNoi.textContent = "🎙 Ghi âm chấm AI";
  nutNoi.setAttribute("aria-pressed", "false");
  document.getElementById("dong-ho").textContent = hetGio
    ? "⏱ Đã hết giờ"
    : `${dangDe[dangDeDangChon].ten} · Đã hoàn thành`;
  hienCongThuc(danhSachDapAn);
}

function veTrangChu() {
  if (!daNopBai && dapAnDaChon.some((dapAn) => dapAn !== null)
    && !window.confirm("Bài làm chưa xong. Bạn có muốn về trang chủ không?")) return;
  dangHoiTim = false;
  clearInterval(boDemThoiGian);
  phienLuyenNoi += 1;
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  if (nhanDangGiongNoi) nhanDangGiongNoi.abort();
  huyGhiAmLuyenNoi();
  hienTrang(trangChu);
  document.getElementById("nut-am-thanh").classList.remove("an");
  document.getElementById("nut-sau").classList.remove("an");
  document.getElementById("nut-nghe").classList.remove("an");
  nutNoi.classList.add("an");
  nutNoi.textContent = "🎙 Ghi âm chấm AI";
  nutNoi.setAttribute("aria-pressed", "false");
  waveAmThanh.classList.add("an");
  document.getElementById("nut-sau").textContent = "Câu tiếp theo →";
  monDangChon = "";
}

function luuBaiLam(dung, diem, phanTich) {
  if (dangBoTro && !dangLuyenTheoLoTrinh) return;
  const key = khoaBaiLamHienTai();
  const cacBaiLam = docLuuTru(key, []);
  if (!Array.isArray(cacBaiLam)) {
    window.alert("Không thể ghi kết quả vì dữ liệu bài làm đã lưu bị lỗi.");
    return;
  }

  const baiLam = {
    hocSinh: tenHocSinh,
    khoi: khoiDangChon,
    mon: tenMon[monDangChon],
    kyNang: kyNangAnh,
    phanMonKHTN: tenPhanMonKHTN[phanMonKHTNDangChon] || "",
    dangDe: dangDe[dangDeDangChon].ten,
    thoiGian: new Date().toISOString(),
    soCauDung: dung,
    tongSoCau: boCauHoiHienTai.length,
    diem: Number(diem.toFixed(1)),
    phanTich,
    chiTiet: boCauHoiHienTai.map((cauHoi, index) => ({
      cauHoi: cauHoi.question,
      chuDe: cauHoi.topic,
      dung: laTraLoiDung(cauHoi, dapAnDaChon[index]),
      dapAn: kyNangAnh === "noi"
        ? loiDocTungCau[index] || "Chưa nhận dạng được giọng nói"
        : cauHoi.loaiCauHoi === "tu-luan-nhieu-y"
          ? cauHoi.parts.map((y, partIndex) => `${y.label}: ${dapAnDaChon[index]?.[partIndex] || "Chưa trả lời"}`).join("; ")
        : cauHoi.loaiCauHoi === "dien-dap-an"
          ? dapAnDaChon[index] || "Chưa trả lời"
        : cauHoi.options[dapAnDaChon[index]] || "Chưa trả lời",
      dapAnDung: cauHoi.loaiCauHoi === "tu-luan-nhieu-y"
        ? cauHoi.parts.map((y) => `${y.label}: ${y.answer}`).join("; ")
        : cauHoi.options?.[cauHoi.answer] || cauHoi.speaking,
      diemLuyen: kyNangAnh === "noi" && diemTungCau[index] !== null
        ? Number((diemTungCau[index] * 100).toFixed(1))
        : null,
      ghiChuLuyen: ghiChuTungCau[index]
    }))
  };
  cacBaiLam.unshift(baiLam);
  const danhSachMoi = cacBaiLam.slice(0, 500);
  ghiLuuTru(key, danhSachMoi);
  baiLamCaNhan = danhSachMoi;
  veLoTrinhCaNhan(baiLamCaNhan);
}

function hienThiBaiLam() {
  const khung = document.getElementById("danh-sach-bai-lam");
  khung.replaceChildren();
  const cacBaiLam = docLuuTru(khoaBaiLamHienTai(), []);
  if (!Array.isArray(cacBaiLam)) {
    khung.textContent = "Dữ liệu kết quả không hợp lệ. Hãy xóa dữ liệu trang hoặc khôi phục từ bản sao lưu.";
    return;
  }
  if (cacBaiLam.length === 0) {
    khung.append(taoThongBao("gv-khong-co", "Chưa có bài làm", "Kết quả làm bài sẽ xuất hiện ở đây khi có học sinh thi trên trình duyệt này."));
    return;
  }

  cacBaiLam.forEach((bai, index) => {
    const details = document.createElement("details");
    details.className = "gv-bai-lam";
    const summary = document.createElement("summary");
    const ngay = new Date(bai.thoiGian);
    summary.textContent = `${bai.hocSinh} · Lớp ${bai.khoi} · ${bai.mon}${bai.kyNang ? ` (${bai.kyNang})` : ""} · ${bai.dangDe} · ${bai.diem}/10 · ${Number.isNaN(ngay.getTime()) ? "" : ngay.toLocaleString("vi-VN")}`;
    details.append(summary);
    const tongKet = document.createElement("p");
    tongKet.textContent = `${bai.soCauDung}/${bai.tongSoCau} câu đúng`;
    details.append(tongKet);
    (bai.phanTich || []).forEach((item) => {
      const hang = document.createElement("p");
      hang.textContent = `${item.topic}: ${item.dung}/${item.tong}`;
      details.append(hang);
    });
    (bai.chiTiet || []).forEach((item, questionIndex) => {
      const hang = document.createElement("p");
      const ketQua = item.dung
        ? "Đúng"
        : `Sai (đã chọn: ${item.dapAn}; đáp án: ${item.dapAnDung})`;
      const nhanDiemLuyen = item.ghiChuLuyen?.startsWith("Điểm phát âm AI:")
        ? "Điểm phát âm AI"
        : "Điểm khớp câu (chấm cũ)";
      const diemLuyen = Number.isFinite(item.diemLuyen)
        ? ` · ${nhanDiemLuyen}: ${item.diemLuyen}/100`
        : "";
      hang.textContent = `Câu ${questionIndex + 1} · ${item.chuDe} · ${ketQua}${diemLuyen}`;
      details.append(hang);
      if (item.ghiChuLuyen) {
        const nhanXet = document.createElement("p");
        nhanXet.textContent = item.ghiChuLuyen;
        details.append(nhanXet);
      }
    });
    khung.append(details);
  });
}

function getBoNganHangDangChon() {
  return nganHangCauHoi[document.getElementById("gv-khoi").value][document.getElementById("gv-mon").value];
}

function hienThiNganHangGiaoVien() {
  const khung = document.getElementById("gv-danh-sach-cau-hoi");
  khung.replaceChildren();
  getBoNganHangDangChon().forEach((cauHoi, index) => {
    const item = document.createElement("article");
    item.className = "gv-cau-hoi";
    const title = document.createElement("strong");
    title.textContent = `${index + 1}. ${cauHoi.topic}${cauHoi.challenge ? " · Nâng cao" : ""}${cauHoi.skill ? ` · ${cauHoi.skill}` : ""}`;
    const prompt = document.createElement("p");
    prompt.textContent = cauHoi.question;
    item.append(title, prompt);
    khung.append(item);
  });
}

function napFormSuaCauHoi(index) {
  const cauHoi = getBoNganHangDangChon()[index];
  cauHoiDangSua = index;
  document.getElementById("gv-tieu-de-form").textContent = `Sửa câu ${index + 1}`;
  document.getElementById("gv-question").value = cauHoi.question;
  document.getElementById("gv-topic").value = cauHoi.topic;
  cauHoi.options.forEach((option, optionIndex) => {
    document.getElementById(`gv-option-${optionIndex}`).value = option;
  });
  document.getElementById("gv-answer").value = String(cauHoi.answer);
  document.getElementById("gv-skill").value = cauHoi.skill || "";
  document.getElementById("gv-explanation").value = cauHoi.explanation;
  document.getElementById("gv-listen").value = cauHoi.listenText || "";
  document.getElementById("gv-speaking").value = cauHoi.speaking || "";
  document.getElementById("gv-challenge").checked = Boolean(cauHoi.challenge);
  document.getElementById("gv-huy").classList.remove("an");
  document.getElementById("gv-thong-bao").textContent = "Đang chỉnh sửa câu hỏi. Bấm Lưu câu hỏi để áp dụng.";
  document.getElementById("gv-question").focus();
}

function huySuaCauHoi() {
  cauHoiDangSua = -1;
  ["gv-question", "gv-topic", "gv-option-0", "gv-option-1", "gv-option-2", "gv-option-3",
    "gv-explanation", "gv-listen", "gv-speaking"].forEach((id) => {
    const input = document.getElementById(id);
    if (input) input.value = "";
  });
  const answer = document.getElementById("gv-answer");
  if (answer) answer.value = "0";
  const skill = document.getElementById("gv-skill");
  if (skill) skill.value = "";
  const challenge = document.getElementById("gv-challenge");
  if (challenge) challenge.checked = false;
  const cancel = document.getElementById("gv-huy");
  if (cancel) cancel.classList.add("an");
  const title = document.getElementById("gv-tieu-de-form");
  if (title) title.textContent = "Thêm câu hỏi";
}

function luuFormCauHoi() {
  const options = [0, 1, 2, 3].map((index) => document.getElementById(`gv-option-${index}`).value.trim());
  const cauHoi = {
    question: document.getElementById("gv-question").value.trim(),
    options,
    answer: Number(document.getElementById("gv-answer").value),
    topic: document.getElementById("gv-topic").value.trim(),
    explanation: document.getElementById("gv-explanation").value.trim()
  };
  const skill = document.getElementById("gv-skill").value;
  const listenText = document.getElementById("gv-listen").value.trim();
  const speaking = document.getElementById("gv-speaking").value.trim();
  if (skill) cauHoi.skill = skill;
  if (listenText) cauHoi.listenText = listenText;
  if (speaking) cauHoi.speaking = speaking;
  if (document.getElementById("gv-challenge").checked) cauHoi.challenge = true;

  if (!laCauHoiHopLe(cauHoi)) {
    document.getElementById("gv-thong-bao").textContent = "Cần nhập câu hỏi, chủ đề, 4 đáp án, đáp án đúng và giải thích.";
    return;
  }
  if (skill === "nghe" && !listenText) {
    document.getElementById("gv-thong-bao").textContent = "Câu luyện nghe cần có lời thoại audio.";
    return;
  }
  if (skill === "noi" && !speaking) {
    document.getElementById("gv-thong-bao").textContent = "Câu luyện nói cần có câu mẫu để nhận dạng.";
    return;
  }

  const bank = getBoNganHangDangChon();
  const nextBank = [...bank];
  if (cauHoiDangSua === -1) nextBank.push(cauHoi);
  else nextBank[cauHoiDangSua] = cauHoi;
  const khoi = document.getElementById("gv-khoi").value;
  const mon = document.getElementById("gv-mon").value;
  nganHangCauHoi[khoi][mon] = nextBank;
  if (luuNganHang()) {
    document.getElementById("gv-thong-bao").textContent = "Đã lưu trong trình duyệt này.";
    huySuaCauHoi();
    hienThiNganHangGiaoVien();
  } else {
    nganHangCauHoi[khoi][mon] = bank;
  }
}

function xoaCauHoi(index) {
  if (!window.confirm("Bạn có chắc muốn xóa câu hỏi này khỏi ngân hàng trên máy này?")) return;
  const bank = getBoNganHangDangChon();
  const nextBank = bank.filter((_, cauIndex) => cauIndex !== index);
  if (nextBank.length === 0) {
    window.alert("Ngân hàng mỗi môn cần ít nhất một câu hỏi.");
    return;
  }
  const khoi = document.getElementById("gv-khoi").value;
  const mon = document.getElementById("gv-mon").value;
  nganHangCauHoi[khoi][mon] = nextBank;
  if (luuNganHang()) {
    huySuaCauHoi();
    hienThiNganHangGiaoVien();
    document.getElementById("gv-thong-bao").textContent = "Đã xóa câu hỏi khỏi ngân hàng trên máy này.";
  } else {
    nganHangCauHoi[khoi][mon] = bank;
  }
}

function xuatNganHang() {
  const file = new Blob([JSON.stringify({ _studyMapVersion: 2, ...nganHangCauHoi }, null, 2)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = "studymap-ngan-hang-cau-hoi.json";
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

function laNganHangHopLe(duLieu) {
  return ["6", "7", "8", "9"].every((khoi) =>
    ["toan", "khtn", "anh"].every((mon) =>
      Array.isArray(duLieu[khoi]?.[mon]) && duLieu[khoi][mon].length > 0
        && duLieu[khoi][mon].every(laCauHoiHopLe)
    )
  );
}

function nhapNganHang(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const duLieu = JSON.parse(String(reader.result));
      if (!laNganHangHopLe(duLieu)) {
        document.getElementById("gv-thong-bao").textContent =
          "Tệp JSON chưa đúng cấu trúc ngân hàng hoặc có câu hỏi sai. Chưa nhập dữ liệu.";
        return;
      }
      const previous = {};
      ["6", "7", "8", "9"].forEach((khoi) => {
        ["toan", "khtn", "anh"].forEach((mon) => {
          if (!previous[khoi]) previous[khoi] = {};
          previous[khoi][mon] = nganHangCauHoi[khoi][mon];
          nganHangCauHoi[khoi][mon] = duLieu[khoi][mon];
        });
      });
      if (duLieu._studyMapVersion !== 2) moRongNganHang();
      if (!luuNganHang()) {
        ["6", "7", "8", "9"].forEach((khoi) => {
          ["toan", "khtn", "anh"].forEach((mon) => {
            nganHangCauHoi[khoi][mon] = previous[khoi][mon];
          });
        });
        return;
      }
      huySuaCauHoi();
      hienThiNganHangGiaoVien();
      document.getElementById("gv-thong-bao").textContent = "Đã nhập ngân hàng câu hỏi vào trình duyệt này.";
    } catch (error) {
      console.error("Không đọc được tệp ngân hàng câu hỏi:", error);
      document.getElementById("gv-thong-bao").textContent = "Không đọc được tệp JSON. Hãy kiểm tra tệp rồi thử lại.";
    }
  };
  reader.onerror = () => {
    document.getElementById("gv-thong-bao").textContent = "Không thể đọc tệp đã chọn.";
  };
  reader.readAsText(file);
  event.target.value = "";
}

document.querySelectorAll(".chon-khoi select").forEach((select) => {
  select.addEventListener("change", () => {
    const control = select.closest(".chon-khoi");
    if (!control) return;
    control.classList.remove("vua-chon");
    void control.offsetWidth;
    control.classList.add("vua-chon");
    window.setTimeout(() => control.classList.remove("vua-chon"), 450);
  });
});

document.getElementById("nut-sau").addEventListener("click", () => doiCau(1));
document.getElementById("nut-nghe").addEventListener("click", phatAudioCauHoi);
nutNgheMau.addEventListener("click", phatMauLuyenNoi);
nutNoi.addEventListener("click", xuLyNutGhiAmLuyenNoi);
document.getElementById("nut-am-thanh").addEventListener("click", (event) => {
  tiengAnMuted = !tiengAnMuted;
  event.currentTarget.textContent = `${tiengAnMuted ? "🔇" : "🔊"} Âm thanh giao diện: ${tiengAnMuted ? "tắt" : "bật"}`;
  event.currentTarget.setAttribute("aria-pressed", String(!tiengAnMuted));
  if (!tiengAnMuted) phatAmTuongTac();
});
document.addEventListener("click", (event) => {
  const button = event.target instanceof Element ? event.target.closest("button") : null;
  if (!button || button.disabled || button.id === "nut-noi" || button.id === "nut-am-thanh"
    || button.dataset.gtSound === "true") return;
  phatAmTuongTac();
});
document.getElementById("gv-khoi").addEventListener("change", () => {
  huySuaCauHoi();
  hienThiNganHangGiaoVien();
});
document.getElementById("gv-mon").addEventListener("change", () => {
  huySuaCauHoi();
  hienThiNganHangGiaoVien();
});
document.getElementById("gv-luu").addEventListener("click", luuFormCauHoi);
document.getElementById("gv-huy").addEventListener("click", huySuaCauHoi);
document.getElementById("gv-xuat").addEventListener("click", xuatNganHang);
document.getElementById("gv-nhap-file").addEventListener("change", nhapNganHang);
document.getElementById("nut-dang-nhap-google").addEventListener("click", dangNhapGoogle);
document.getElementById("nut-dang-nhap-lo-trinh")?.addEventListener("click", dangNhapGoogle);
document.getElementById("nut-dang-nhap-email").addEventListener("click", dangNhapBangEmail);
document.getElementById("nut-dang-nhap-email-lo-trinh")?.addEventListener("click", dangNhapBangEmail);
document.getElementById("nut-dang-xuat-google").addEventListener("click", dangXuatGoogle);
document.getElementById("khoi-hoc").addEventListener("change", () => {
  veLoTrinhCaNhan(taiKhoanDangNhap ? baiLamCaNhan : docLuuTru(keyBaiLam, []));
  const grade = document.getElementById("khoi-hoc").value;
  if (taiKhoanDangNhap) capNhatHoSoFirebase(taiKhoanDangNhap, grade);
  window.studyMapFeatures?.gradeChanged(grade);
});
const phienBanNganHang = napNganHangDaLuu();
if (phienBanNganHang < 2) {
  moRongNganHang();
  luuNganHang();
}
khoiTaoFirebase();
window.chonMon = chonMon;
window.veTrangChu = veTrangChu;
window.moChonTiengAnh = moChonTiengAnh;
window.moChonKHTN = moChonKHTN;
window.phatAmTuongTac = phatAmTuongTac;
window.phatAmPhanHoi = phatAmPhanHoi;
if (window.__studyMapMathJaxFailed) window.hienThiCongThucFallback();
})();
