(() => {
  const OPTION_LABELS = {
    design: "Giao diện đẹp và dễ dùng",
    motion: "Hiệu ứng trực quan sinh động",
    lessons: "Bài học dễ hiểu và thú vị",
    practice: "Luyện tập và sửa lỗi hữu ích",
    farm: "Nông trại sinh sôi",
    companion: "Pet đồng hành",
    achievements: "Thành tựu và bảng xếp hạng"
  };
  const AVATARS = {
    default: "🎓",
    sunrise: "🌅",
    comet: "☄️",
    lotus: "🌷",
    phoenix: "🔥"
  };
  const PETS = {
    cat: "🐱", dog: "🐶", rabbit: "🐰", dragon: "🐲", robot: "🤖",
    owl: "🦉", fox: "🦊", "moon-cat": "🐈‍⬛", "season-pet": "🦄", "top-dragon": "🐉✨",
    firefly: "✨", koi: "🐟", "red-panda": "🦝", "cloud-rabbit": "☁️🐇",
    "crystal-fox": "💎🦊", "star-deer": "🌟🦌", "moon-moth": "🌙🦋", "coral-otter": "🪸🦦"
  };
  const PET_NAMES = {
    cat: "Mèo", dog: "Cún", rabbit: "Thỏ", dragon: "Rồng", robot: "Robot",
    owl: "Cú học giả", fox: "Cáo tinh anh", "moon-cat": "Mèo ánh trăng",
    "season-pet": "Pet mùa giải", "top-dragon": "Long Vân vinh danh",
    firefly: "Đom đóm ngọc", koi: "Cá Koi ánh trăng", "red-panda": "Gấu trúc đỏ",
    "cloud-rabbit": "Thỏ mây", "crystal-fox": "Cáo pha lê", "star-deer": "Hươu sao",
    "moon-moth": "Bướm đêm ánh trăng", "coral-otter": "Rái cá san hô"
  };
  const COLLECTIBLE_PET_IDS = new Set([
    "owl", "fox", "moon-cat", "season-pet", "top-dragon",
    "firefly", "koi", "red-panda", "cloud-rabbit", "crystal-fox", "star-deer", "moon-moth", "coral-otter"
  ]);
  function petCopies(profile, pet) {
    const copies = Number(profile.petCopies?.[pet]);
    if (Number.isInteger(copies) && copies > 0) return copies;
    return (profile.owned || []).includes(pet) ? 1 : 0;
  }
  const ANIMALS = {
    chicken: { name: "Gà đẻ trứng", icon: "🐔", product: "egg", sellGems: 2, interval: 30 * 60 * 1000 },
    cow: { name: "Bò sữa", icon: "🐄", product: "milk", sellGems: 4, interval: 2 * 60 * 60 * 1000 },
    sheep: { name: "Cừu lấy lông", icon: "🐑", product: "wool", sellGems: 3, interval: 90 * 60 * 1000 },
    bee: { name: "Ong lấy mật", icon: "🐝", product: "honey", sellGems: 5, interval: 75 * 60 * 1000 },
    rabbit: { name: "Thỏ vườn", icon: "🐇", product: "carrot", sellGems: 1, interval: 45 * 60 * 1000 }
  };
  const ANIMAL_CARE_COOLDOWN_MS = 12 * 60 * 60 * 1000;
  const CROP_ICONS = { common: "🌱", rare: "🌟" };
  const FARM_CATALOG = window.StudyMapFarmCatalog || { seeds: [], pets: [], eggs: [] };
  const WEATHER = FARM_CATALOG.weather || {};
  function refreshFarmWeather(state, now) {
    if (state.weatherAt && now - state.weatherAt < FARM_WEATHER_INTERVAL_MS) return false;
    const available = Object.keys(WEATHER).filter((kind) => kind !== state.weather);
    state.weather = available[Math.floor(Math.random() * available.length)];
    state.weatherAt = now;
    return true;
  }

  function updateEggActions() {
    const hatchButton = document.getElementById("sf-hatch-egg");
    const selection = [...document.querySelectorAll(".sf-incubator-quantity")]
      .map((input) => ({ eggId: input.dataset.eggId, quantity: Number(input.textContent) || 0 }))
      .filter((item) => item.quantity > 0);
    const selectedCount = selection.reduce((sum, item) => sum + item.quantity, 0);
    if (hatchButton) {
      const incubating = Boolean(farm?.incubatingEgg);
      const readyToClaim = incubating && Date.now() >= Number(farm.incubatingEgg.hatchAt);
      hatchButton.disabled = incubating ? !readyToClaim : selectedCount < 1 || selectedCount > 3;
      hatchButton.textContent = incubating
        ? readyToClaim ? `🐣 Nhận ${farm.incubatingEgg.pets?.length || 1} pet vừa nở` : "🥚 Đang ấp trong vườn"
        : selectedCount ? `🥚 Ấp ${selectedCount}/3 trứng` : "🥚 Chọn trứng để ấp";
      hatchButton.title = incubating ? readyToClaim ? "Trứng đã nở, nhận pet của bạn." : "Chờ trứng nở xong rồi quay lại nhận pet nhé." : "";
    }
    document.querySelectorAll(".sf-incubator-egg-plus").forEach((button) => {
      const input = button.parentElement?.querySelector(".sf-incubator-quantity");
      const selectedEggId = input?.dataset.eggId;
      button.disabled = Boolean(farm?.incubatingEgg)
        || selectedCount >= 3
        || !selectedEggId
        || (Number(farm?.eggs?.[selectedEggId]) || 0) <= (Number(input?.textContent) || 0);
    });
    document.querySelectorAll(".sf-incubator-egg-minus").forEach((button) => {
      const input = button.parentElement?.querySelector(".sf-incubator-quantity");
      button.disabled = Boolean(farm?.incubatingEgg) || (Number(input?.textContent) || 0) <= 0;
    });
    const selectionCount = document.getElementById("sf-incubator-selection-count");
    if (selectionCount) {
      selectionCount.textContent = selectedCount
        ? `Đã chọn ${selectedCount}/3 trứng · trứng lâu nở nhất quyết định thời gian mẻ`
        : "Chọn từ 1 đến 3 trứng; có thể trộn nhiều loại.";
    }
  }
  const FEEDBACK_BLOCKLIST = new Set([
    "dit", "địt", "djt", "dm", "đm", "dmm", "đmm", "dcm", "đcm", "dkm", "đkm", "đéo", "deo",
    "vcl", "vkl", "clgt", "cac", "cặc", "lon", "lồn", "buoi", "buồi", "đĩ",
    "ngu", "khon", "khốn", "matday", "mấtdạy", "sucvat", "súcvật", "dosucvat", "concho",
    "fuck", "fucking", "shit", "bitch", "asshole", "bastard"
  ]);
  const FEEDBACK_BLOCKED_PHRASES = ["concho", "dosucvat", "sucvat", "occho", "thangngu", "conngu", "dongu", "mayngu", "ngungoc", "khonnan", "khonkiep", "matday", "ditme", "ditconme", "dmm", "dcm", "dkm"];
  const AMBIGUOUS_FEEDBACK_TERMS = new Set(["cac", "lon", "buoi", "ngu", "khon", "deo"]);
  const ACCENTED_FEEDBACK_TERMS = new Set(["đĩ", "đéo", "địt", "cặc", "lồn", "buồi", "khốn"]);
  const LOCAL_FARM_KEY = "studymap-farm-local-v1";
  const LOCAL_PROFILE_KEY = "studymap-profile-local-v1";
  const LOCAL_FEEDBACK_KEY = "studymap-feedback-local-v1";
  const LOCAL_PENDING_FEEDBACK_KEY = "studymap-feedback-pending-v1";
  const LOCAL_PUBLIC_FEEDBACK_CACHE_KEY = "studymap-feedback-public-cache-v1";
  const LOCAL_POLLS_KEY = "studymap-polls-local-v1";
  const FARM_WEATHER_INTERVAL_MS = 30 * 60 * 1000;
  const pollStatsWarnings = new Set();
  const pollStatsSubscriptions = new Map();
  let supabaseClient;
  const pollVoteSyncs = new Set();
  const pollVoteSyncLastAttempt = new Map();
  const POLL_SYNC_RETRY_INTERVAL_MS = 5 * 60_000;
  const MAX_POLL_SYNC_BATCH = 5;
  const MAX_FEEDBACK_SYNC_BATCH = 4;
  const LEADERBOARD_REFRESH_INTERVAL_MS = 15_000;
  const ACCOUNT_SYNC_INTERVAL_MS = 15_000;
  let feedbackSyncLastAttempt = 0;
  const pendingAccountRequestIds = new Map();
  let app = null;
  let user = null;
  let auth = null;
  let profile = null;
  let profileNameDirty = false;
  let profileNameRevision = 0;
  let farm = null;
  let farmShop = null;
  let selectedFarmSeedId = "";
  let farmBackpackOpen = false;
  let accountReadOnlyFallback = false;
  let profileReadOnlyFallback = false;
  let farmReadOnlyFallback = false;
  let leaderboardRequestSequence = 0;
  let weeklyRewardRefreshTimer = null;
  let weeklyRewardRequestSequence = 0;
  let farmRequestSequence = 0;
  let farmGrowthTimer = null;
  let farmRefreshTimer = null;
  const farmActionsInFlight = new Set();
  let farmWeatherTimer = null;
  let farmMarketOpen = false;
  let userGeneration = 0;
  let pocketbaseEnabled = false;
  let pocketbaseModeCheckInFlight = false;
  let profileUnsubscribe = null;
  let farmUnsubscribe = null;
  let resourcesUnsubscribe = null;
  let pocketbaseRealtimeUid = "";
  let resourceSyncTimer = null;
  let applyingPocketBaseResources = false;
  let leaderboardRank = null;
  let leaderboardScope = "";
  let leaderboardPage = 0;
  const LEADERBOARD_PAGE_SIZE = 8;
  let leaderboardUnsubscribe = null;
  let leaderboardListenerKey = "";
  let leaderboardSnapshotCache = null;
  let leaderboardRenderedSignature = "";
  let leaderboardRefreshTimer = null;
  const leaderboardRequestsInFlight = new Set();
  let rewardQueue = Promise.resolve();
  let feedbackUnsubscribe = null;
  let publicFeedbackSnapshot = null;
  let publicFeedbackWarning = "";
  let feedbackRefreshTimer = null;
  let feedbackRefreshInFlight = false;
  let feedbackRefreshRequested = false;
  let accountSyncTimer = null;
  let accountSyncInFlight = false;
  let initialized = false;

  function node(tag, text, className) {
    const element = document.createElement(tag);
    if (text !== undefined) element.textContent = text;
    if (className) element.className = className;
    return element;
  }

  function getSupabaseClient() {
    if (supabaseClient) return supabaseClient;
    const config = window.studyMapSupabaseConfig;
    const createClient = window.supabase?.createClient;
    if (!config?.url || !config?.publishableKey) {
      return null;
    }
    if (typeof createClient !== "function") return null;
    try {
      supabaseClient = createClient(config.url, config.publishableKey, {
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
      });
    } catch (error) {
      console.error("Không khởi tạo được kết nối realtime Supabase:", error);
    }
    return supabaseClient || null;
  }

  function readLocal(key, fallback) {
    try {
      const value = localStorage.getItem(localDataKey(key));
      return value ? JSON.parse(value) : fallback;
    } catch (error) {
      console.error(`Không đọc được dữ liệu StudyMap (${key}):`, error);
      return fallback;
    }
  }

  function writeLocal(key, value) {
    try {
      localStorage.setItem(localDataKey(key), JSON.stringify(value));
      return true;
    } catch (error) {
      console.error(`Không lưu được dữ liệu StudyMap (${key}):`, error);
      showNotice("Không lưu được dữ liệu trên thiết bị này. Hãy kiểm tra dung lượng lưu trữ của trình duyệt.", true);
      return false;
    }
  }

  function showNotice(message, isError = false, target = document.getElementById("sf-status")) {
    if (!target) return;
    target.textContent = message;
    target.classList.toggle("sf-error", isError);
  }

  function showPurchaseCelebration(itemName, icon = "✨", sourceElement = null, title = "Đã mua thành công!") {
    document.querySelector(".sf-purchase-celebration")?.remove();
    const celebration = node("div", undefined, "sf-purchase-celebration");
    celebration.setAttribute("role", "status");
    celebration.setAttribute("aria-live", "polite");
    const burst = node("span", icon, "sf-purchase-burst");
    const copy = node("div", undefined, "sf-purchase-copy");
    copy.append(node("strong", title), node("span", itemName));
    celebration.append(burst, copy);

    if (sourceElement) {
      sourceElement.classList.remove("sf-purchase-success");
      void sourceElement.offsetWidth;
      sourceElement.classList.add("sf-purchase-success");
      window.setTimeout(() => sourceElement.classList.remove("sf-purchase-success"), 1200);
    }

    document.body.append(celebration);
    for (let index = 0; index < 12; index += 1) {
      const particle = node("span", index % 3 === 0 ? "✦" : "•", "sf-purchase-particle");
      const angle = (360 / 12) * index;
      particle.style.setProperty("--particle-angle", `${angle}deg`);
      particle.style.setProperty("--particle-delay", `${(index % 4) * 35}ms`);
      celebration.append(particle);
    }
    window.setTimeout(() => celebration.classList.add("is-leaving"), 1800);
    window.setTimeout(() => celebration.remove(), 2200);
  }

  function localDataKey(key) {
    return user ? `${key}:${user.uid}` : key;
  }

  function currentAuth() {
    const firebase = window.firebase;
    if (!firebase?.apps?.length || !firebase.auth) return null;
    try {
      return firebase.auth();
    } catch (error) {
      console.error("Không truy cập được phiên Firebase Auth:", error);
      return null;
    }
  }

  function getFirebase() {
    const api = window.studyMapApp?.getFirebase?.();
    if (!api) return null;
    return api;
  }

  function getPocketBase() {
    return window.studyMapPocketBase || null;
  }

  async function saveProfileThroughBackend(profileData) {
    if (pocketbaseEnabled) {
      return { profile: await getPocketBase()?.saveProfile(auth?.currentUser, profileData) };
    }
    return api("profile-update", profileData);
  }

  async function enablePocketBase() {
    const pocketbase = getPocketBase();
    if (!pocketbase) return false;
    try {
      const status = await pocketbase.getStatus();
      pocketbaseEnabled = Boolean(status.enabled);
      return pocketbaseEnabled;
    } catch (error) {
      pocketbaseEnabled = false;
      console.warn("Không kiểm tra được trạng thái PocketBase; tiếp tục dùng các nguồn hiện tại:", error);
      return false;
    }
  }

  async function refreshPocketBaseMode() {
    if (pocketbaseModeCheckInFlight || !user || document.visibilityState === "hidden") return;
    pocketbaseModeCheckInFlight = true;
    const activeUid = user.uid;
    try {
      const status = await getPocketBase()?.getStatus();
      const enabled = Boolean(status?.enabled);
      if (enabled === pocketbaseEnabled) return;
      const firebaseUser = auth?.currentUser;
      if (firebaseUser?.uid === activeUid && user?.uid === activeUid) await setUser(firebaseUser);
    } catch (error) {
      if (pocketbaseEnabled && user?.uid === activeUid) {
        console.warn("Không kiểm tra được PocketBase; chuyển về Firebase Firestore:", error);
        const firebaseUser = auth?.currentUser;
        if (firebaseUser?.uid === activeUid) await setUser(firebaseUser);
      }
    } finally {
      pocketbaseModeCheckInFlight = false;
    }
  }

  async function refreshSyncedAccountData() {
    if (!user || document.visibilityState !== "visible" || accountSyncInFlight) return;
    accountSyncInFlight = true;
    const generation = userGeneration;
    try {
      const activeUid = user.uid;
      const [profileResult, resourcesResult] = await Promise.all([
        api("profile-get", {
          grade: document.getElementById("khoi-hoc")?.value || "6",
          legacyGems: app?.getState?.().gems || 0
        }, false),
        api("resources-get", {}, false)
      ]);
      if (generation !== userGeneration || !user || user.uid !== activeUid) return;
      if (profileResult?.profile) {
        profile = profileResult.profile;
        profileReadOnlyFallback = Boolean(profileResult.readOnlyFallback);
        accountReadOnlyFallback = profileReadOnlyFallback || farmReadOnlyFallback;
        const state = app?.getState?.();
        if (state && Number.isFinite(Number(profile.gems))) {
          state.gems = Math.max(0, Number(profile.gems));
          app.saveState(state);
        }
        app?.setCompanion?.(profile.pet);
        renderProfile();
        renderStats();
        renderShop();
        renderFarmCompanion();
      }
      if (resourcesResult?.resources && Number.isInteger(Number(resourcesResult.resources.hearts))) {
        applyPocketBaseHearts(Number(resourcesResult.resources.hearts));
      }
      await Promise.all([
        loadLeaderboard(),
        loadWeeklyRewardStatus(),
        loadFarm(),
        refreshPublicFeedback()
      ]);
    } catch (error) {
      if (generation === userGeneration) {
        console.warn("Không làm mới đồng bộ tài khoản định kỳ:", error);
      }
    } finally {
      accountSyncInFlight = false;
    }
  }

  function startAccountPolling() {
    if (accountSyncTimer !== null) return;
    accountSyncTimer = window.setInterval(() => {
      if (document.visibilityState === "visible") void refreshSyncedAccountData();
    }, ACCOUNT_SYNC_INTERVAL_MS);
  }

  function stopAccountPolling() {
    if (accountSyncTimer !== null) {
      window.clearInterval(accountSyncTimer);
      accountSyncTimer = null;
    }
  }

  function stopPocketBaseRealtime() {
    profileUnsubscribe?.();
    farmUnsubscribe?.();
    resourcesUnsubscribe?.();
    profileUnsubscribe = null;
    farmUnsubscribe = null;
    resourcesUnsubscribe = null;
    pocketbaseRealtimeUid = "";
    if (resourceSyncTimer !== null) {
      window.clearTimeout(resourceSyncTimer);
      resourceSyncTimer = null;
    }
  }

  function schedulePocketBaseResourceSync(resources) {
    if (!pocketbaseEnabled || applyingPocketBaseResources || !user
      || resources?.uid !== user.uid || !Number.isInteger(resources.hearts)) return;
    if (resourceSyncTimer !== null) window.clearTimeout(resourceSyncTimer);
    resourceSyncTimer = window.setTimeout(async () => {
      resourceSyncTimer = null;
      try {
        await getPocketBase()?.saveResources(auth?.currentUser, { hearts: resources.hearts });
      } catch (error) {
        console.warn("Không đồng bộ được số tim lên PocketBase:", error);
      }
    }, 500);
  }

  function applyPocketBaseHearts(hearts) {
    if (!Number.isInteger(Number(hearts))) return;
    applyingPocketBaseResources = true;
    try {
      app?.setHeartCount?.(hearts);
    } finally {
      applyingPocketBaseResources = false;
    }
  }

  async function setupPocketBaseRealtime(firebaseUser) {
    const pocketbase = getPocketBase();
    if (!pocketbase || !firebaseUser?.uid || !pocketbaseEnabled) return;
    if (pocketbaseRealtimeUid === firebaseUser.uid) return;
    stopPocketBaseRealtime();
    pocketbaseRealtimeUid = firebaseUser.uid;
    try {
      const resources = await pocketbase.getResources(firebaseUser);
      if (user?.uid !== firebaseUser.uid) {
        if (pocketbaseRealtimeUid === firebaseUser.uid) pocketbaseRealtimeUid = "";
        return;
      }
      if (resources && Number.isInteger(Number(resources.hearts))) {
        applyPocketBaseHearts(Number(resources.hearts));
      }
      resourcesUnsubscribe = pocketbase.subscribeResources(firebaseUser, (snapshot) => {
        if (user?.uid === firebaseUser.uid && snapshot) applyPocketBaseHearts(Number(snapshot.hearts));
      }, { onError: (error) => console.warn("PocketBase resource realtime bị gián đoạn:", error) });
      profileUnsubscribe = pocketbase.subscribeProfile(firebaseUser, (snapshot) => {
        if (!snapshot || user?.uid !== firebaseUser.uid) return;
        profile = snapshot;
        const state = app?.getState?.();
        if (state && Number.isFinite(Number(profile.gems))) {
          state.gems = Math.max(0, Number(profile.gems));
          app.saveState(state);
        }
        app?.setCompanion?.(profile.pet);
        renderProfile();
        renderStats();
        renderShop();
        renderFarmCompanion();
      }, { onError: (error) => console.warn("PocketBase profile realtime bị gián đoạn:", error) });
      farmUnsubscribe = pocketbase.subscribeFarm(firebaseUser, (snapshot) => {
        if (!snapshot || user?.uid !== firebaseUser.uid) return;
        farm = snapshot;
        renderFarm();
      }, { onError: (error) => console.warn("PocketBase farm realtime bị gián đoạn:", error) });
      pollStatsSubscriptions.forEach((subscription) => {
        subscription.unsubscribers.forEach((unsubscribe) => unsubscribe());
      });
      pollStatsSubscriptions.clear();
      refreshVisiblePolls();
      leaderboardUnsubscribe?.();
      leaderboardUnsubscribe = null;
      leaderboardListenerKey = "";
      setupLeaderboardRealtime();
      feedbackUnsubscribe?.();
      feedbackUnsubscribe = null;
      if (feedbackRefreshTimer !== null) window.clearInterval(feedbackRefreshTimer);
      feedbackRefreshTimer = null;
      renderLocalFeedback();
    } catch (error) {
      stopPocketBaseRealtime();
      console.error("Không khởi tạo được PocketBase realtime; các luồng Firebase hiện tại vẫn tiếp tục:", error);
    }
  }

  function serverTimestamp() {
    return window.firebase?.firestore?.FieldValue?.serverTimestamp?.();
  }

  function weekKey(date = new Date()) {
    const monday = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
    const day = monday.getUTCDay() || 7;
    monday.setUTCDate(monday.getUTCDate() - day + 1);
    return monday.toISOString().slice(0, 10);
  }

  function compareLeaderboardEntries(left, right) {
    const pointsDifference = (Number(right.points) || 0) - (Number(left.points) || 0);
    if (pointsDifference) return pointsDifference;
    const leftTime = Number(left.updatedAt) || Date.parse(left.updatedAt) || 0;
    const rightTime = Number(right.updatedAt) || Date.parse(right.updatedAt) || 0;
    return leftTime - rightTime
      || left.uid.localeCompare(right.uid);
  }

  function dateKey() {
    return new Date().toISOString().slice(0, 10);
  }

  function validDocumentId(value, maxLength = 100) {
    return typeof value === "string" && value.length > 0 && value.length <= maxLength
      && /^[A-Za-z0-9_-]+$/.test(value);
  }

  function cleanText(value, maxLength) {
    return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
  }

  async function api(action, data = {}, isPublic = false) {
    const fb = getFirebase();
    const db = fb?.db;
    const fbAuth = fb?.auth;
    const currentUser = fbAuth?.currentUser;
    const uid = currentUser?.uid;

    const serverManagedActions = new Set([
      "profile-get",
      "profile-update",
      "claim-login-reward",
      "claim-pet-welcome-reward",
      "resources-get",
      "leaderboard",
      "answer-submit",
      "shop-redeem",
      "game-purchase",
      "claim-limited",
      "farm-read",
      "farm-action",
      "weekly-reward-status",
      "claim-weekly-reward",
      "poll-vote",
      "poll-stats",
      "feedback-submit",
      "feedback-list"
    ]);
    const accountMutationActions = new Set([
      "profile-update",
      "claim-login-reward",
      "claim-pet-welcome-reward",
      "answer-submit",
      "shop-redeem",
      "game-purchase",
      "claim-limited",
      "farm-action",
      "claim-weekly-reward"
    ]);
    if (accountReadOnlyFallback && accountMutationActions.has(action)) {
      throw new Error("Đang xem bản sao chỉ đọc vì Firestore hết hạn mức. Giao dịch sẽ mở lại khi dữ liệu chính hoạt động.");
    }
    if (!db && !serverManagedActions.has(action)) {
      throw new Error("Chưa kết nối Firebase. Dữ liệu chỉ lưu cục bộ.");
    }
    if (!isPublic && !currentUser) throw new Error("Hãy đăng nhập Google để đồng bộ tính năng này.");
    if (serverManagedActions.has(action)) {
      const requestKey = accountMutationActions.has(action)
        ? JSON.stringify([uid, action, data])
        : "";
      const requestId = requestKey
        ? pendingAccountRequestIds.get(requestKey) || crypto.randomUUID()
        : "";
      if (requestKey) pendingAccountRequestIds.set(requestKey, requestId);
      const headers = { "Content-Type": "application/json" };
      if (!isPublic || action === "poll-vote") {
        if (!currentUser) throw new Error("Hãy đăng nhập Google để lưu bình chọn vào thống kê chung.");
        headers.Authorization = `Bearer ${await currentUser.getIdToken()}`;
      }
      let response;
      try {
        response = await fetch("/api/study", {
          method: "POST",
          headers,
          body: JSON.stringify({ action, ...data, ...(requestId ? { requestId } : {}) })
        });
      } catch (cause) {
        const message = window.location.protocol === "file:"
          ? "Bạn đang mở StudyMap bằng file:// nên API không hoạt động. Chạy npm start rồi mở http://127.0.0.1:3000, hoặc dùng trang đã triển khai."
          : "Không kết nối được API StudyMap. Hãy kiểm tra kết nối hoặc cấu hình triển khai Vercel.";
        const error = new Error(message);
        error.status = 503;
        error.cause = cause;
        throw error;
      }
      const responseText = await response.text();
      let result;
      try {
        result = JSON.parse(responseText);
      } catch {
        const status = response.status >= 400 ? response.status : 503;
        const purchaseActions = new Set(["shop-redeem", "game-purchase", "farm-action"]);
        const isPurchase = purchaseActions.has(action);
        const message = response.status === 504
          ? isPurchase
            ? "Máy chủ phản hồi quá thời gian (HTTP 504), nên chưa xác nhận được giao dịch. Đừng bấm mua liên tục; hãy tải lại trang, kiểm tra kim cương và vật phẩm rồi mới thử lại."
            : "Máy chủ phản hồi quá thời gian (HTTP 504). Hãy thử lại sau khi máy chủ hoạt động ổn định."
          : `API StudyMap không trả về JSON (HTTP ${response.status}). Hãy thử lại sau; nếu lỗi tiếp diễn, kiểm tra trạng thái máy chủ Vercel.`;
        const error = new Error(
          message
        );
        error.status = status;
        throw error;
      }
      if (!response.ok) {
        if (requestKey && response.status >= 400 && response.status < 500) {
          pendingAccountRequestIds.delete(requestKey);
        }
        const error = new Error(result.error || "Không thể hoàn tất yêu cầu lúc này.");
        error.status = response.status;
        throw error;
      }
      if (requestKey) pendingAccountRequestIds.delete(requestKey);
      return result;
    }

    throw new Error("Hành động StudyMap chưa được đăng ký qua API máy chủ.");

    if (action === "leaderboard") {
      const scope = data.scope;
      if (scope !== "all" && !["6", "7", "8", "9"].includes(String(scope))) throw new Error("Khối học không hợp lệ.");
      const currentWeek = weekKey();
      const snap = await db.collection("studyWeeklyLeaderboards").doc(`${currentWeek}_${scope}`)
        .collection("entries")
        .orderBy("points", "desc")
        .limit(30)
        .get();
      const entries = snap.docs.map((doc) => {
        const value = doc.data();
        return {
          uid: doc.id,
          displayName: value.displayName || "Học sinh StudyMap",
          grade: value.grade || "",
          avatar: value.avatar || "default",
          pet: value.pet || "",
          frame: value.frame === "rainbow" ? "rainbow" : "",
          points: Math.max(0, Number(value.points) || 0),
          updatedAt: value.updatedAt?.toMillis?.() || 0
        };
      }).sort(compareLeaderboardEntries);
      const weekEnd = new Date(`${currentWeek}T00:00:00.000Z`);
      weekEnd.setUTCDate(weekEnd.getUTCDate() + 7);
      return { entries, week: currentWeek, weekEndsAt: weekEnd.toISOString() };
    }

    if (action === "feedback-list") {
      const snap = await db.collection("studyFeedback").orderBy("createdAt", "desc").limit(40).get();
      return {
        feedback: snap.docs.map((item) => ({
          text: item.data().text,
          displayName: item.data().displayName || "Học sinh StudyMap",
          createdAt: item.data().createdAt?.toDate?.().toISOString() || ""
        })).filter((item) => typeof item.text === "string" && isCivilFeedback(item.text)).slice(0, 20)
      };
    }

    if (!currentUser) throw new Error("Hãy đăng nhập Google để đồng bộ tính năng này.");

    if (action === "profile-get") {
      const profileRef = db.collection("studyProfiles").doc(uid);
      const snap = await profileRef.get();
      const prof = snap.exists ? snap.data() : defaultProfile(uid, currentUser.displayName, data.grade, data.legacyGems);
      if (!snap.exists) await profileRef.set(prof);
      return { profile: { ...prof, createdAt: undefined, updatedAt: undefined } };
    }

    if (action === "profile-update") {
      const displayName = cleanText(data.displayName, 40);
      const grade = String(data.grade || "");
      const avatar = String(data.avatar || "default");
      const pet = String(data.pet || "");
      if (!displayName || !["6", "7", "8", "9"].includes(grade) || !Object.keys(AVATARS).includes(avatar) || !Object.keys(PETS).includes(pet)) {
        throw new Error("Tên, khối hoặc vật phẩm hồ sơ không hợp lệ.");
      }
      const profileRef = db.collection("studyProfiles").doc(uid);
      const snap = await profileRef.get();
      const current = snap.exists ? snap.data() : defaultProfile(uid, currentUser.displayName, grade, 0);
      if (!(current.owned || ["default"]).includes(avatar) || (pet && !["", "cat", "dog", "rabbit", "dragon", "robot"].includes(pet) && !(current.owned || []).includes(pet))) {
        throw new Error("Bạn chưa mở khóa vật phẩm này.");
      }
      const updated = { ...current, displayName, grade, avatar, pet, updatedAt: serverTimestamp() };
      await profileRef.set(updated, { merge: true });
      return { profile: { ...updated, createdAt: undefined, updatedAt: undefined } };
    }

    if (action === "shop-redeem") {
      const itemId = String(data.itemId || "");
      const SHOP_ITEMS = {
        "avatar-sunrise": { cost: 35, kind: "avatar", value: "sunrise" },
        "avatar-comet": { cost: 55, kind: "avatar", value: "comet" },
        "avatar-lotus": { cost: 75, kind: "avatar", value: "lotus" },
        "avatar-phoenix": { cost: 140, kind: "avatar", value: "phoenix" },
        "pet-owl": { cost: 600, kind: "pet", value: "owl" },
        "pet-fox": { cost: 950, kind: "pet", value: "fox" },
        "pet-moon-cat": { cost: 1500, kind: "pet", value: "moon-cat" }
      };
      const item = SHOP_ITEMS[itemId];
      if (!item) throw new Error("Vật phẩm cửa hàng không hợp lệ.");
      const profileRef = db.collection("studyProfiles").doc(uid);
      const ownedRef = db.collection("studyOwnedItems").doc(`${uid}_${item.value}`);
      const result = await db.runTransaction(async (transaction) => {
        const [current, owned] = await Promise.all([transaction.get(profileRef), transaction.get(ownedRef)]);
        const data2 = current.exists ? current.data() : defaultProfile(uid, currentUser.displayName, "6", 0);
        if (owned.exists) return { error: "Bạn đã sở hữu vật phẩm này.", profile: data2 };
        if ((Number(data2.gems) || 0) < item.cost) return { error: "Chưa đủ kim cương.", profile: data2 };
        const updated = { ...data2, gems: data2.gems - item.cost, owned: [...new Set([...(data2.owned || ["default"]), item.value])] };
        transaction.set(profileRef, updated, { merge: true });
        transaction.create(ownedRef, { uid, itemId, createdAt: serverTimestamp() });
        return { profile: updated };
      });
      if (result.error) throw new Error(result.error);
      return { profile: { gems: result.profile.gems, owned: result.profile.owned } };
    }

    if (action === "farm-read") {
      const snap = await db.collection("studyFarms").doc(uid).get();
      return { farm: farmState(snap.exists ? snap.data() : null) };
    }

    if (action === "farm-action") {
      return { farm: await runFarmActionFirestore(db, uid, data.operation, data) };
    }

    throw new Error("Hành động không hỗ trợ.");
  }

  function defaultProfile(uid, displayName, grade, legacyGems) {
    const name = cleanText(displayName, 40);
    return {
      displayName: name && !hasInappropriateDisplayName(name) ? name : "Học sinh StudyMap",
      grade: ["6", "7", "8", "9"].includes(grade) ? grade : "6",
      avatar: "default",
      pet: "",
      gems: Math.max(0, Math.min(100, Math.floor(Number(legacyGems) || 0))),
      points: 0,
      owned: ["default"],
      frame: "",
      ownedFrames: [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };
  }

  function farmState(value) {
    const DEFAULT_FARM = {
      plots: Array(6).fill(null),
      animals: [],
      seeds: { carrot: 3 },
      eggs: {}, incubatingEgg: null, pets: [], gardenPetIds: [],       equippedPets: [],
      petCooldowns: {}, produce: {},
      weather: "sunny",
      weatherAt: Date.now(),
      version: 3,
      starterAnimalGranted: false
    };
    if (!value || typeof value !== "object") return { ...DEFAULT_FARM };
    return {
      ...DEFAULT_FARM,
      ...value,
      plots: Array.from({ length: 6 }, (_, index) => {
        const crop = value.plots?.[index];
        if (!crop) return null;
        const seedId = crop.seedId || (crop.kind === "rare" ? "dragon-fruit" : "carrot");
        const seed = FARM_CATALOG.seeds.find((item) => item.id === seedId);
        if (!seed) return null;
        const harvestCount = Math.max(0, Math.floor(Number(crop.harvestCount) || 0));
        if (seed.harvest !== "multiple" && harvestCount >= seed.harvestLimit) return null;
        if (seed.harvest === "multiple" && harvestCount >= seed.harvestLimit) {
          return {
            ...crop,
            seedId,
            plantedAt: Number(crop.lastHarvestAt) || Number(crop.plantedAt) || Date.now(),
            wateredAt: 0,
            harvestCount: 0,
            growMs: seed.regrowMs
          };
        }
        return {
          ...crop,
          seedId,
          harvestCount: Math.min(seed.harvestLimit, harvestCount),
          ...(Number(crop.growMs) >= seed.regrowMs ? { growMs: seed.regrowMs } : {})
        };
      }),
      animals: Array.isArray(value.animals) ? value.animals.slice(0, 10) : [],
      seeds: {
        ...DEFAULT_FARM.seeds,
        ...(value.seeds && typeof value.seeds === "object" ? value.seeds : {}),
        carrot: Math.min(99, (Number(value.seeds?.carrot) || 0) + (Number(value.seeds?.common) || 0)),
        "dragon-fruit": Math.min(99, (Number(value.seeds?.["dragon-fruit"]) || 0) + (Number(value.seeds?.rare) || 0))
      },
      eggs: value.eggs && typeof value.eggs === "object" ? value.eggs : {},
      incubatingEgg: FARM_CATALOG.normalizeIncubatingEgg(value.incubatingEgg),
      pets: Array.isArray(value.pets) ? value.pets : [],
      petCooldowns: Object.fromEntries((Array.isArray(value.pets) ? value.pets : [])
        .filter((pet) => pet && typeof pet.instanceId === "string")
        .map((pet) => [pet.instanceId, Number(value.petCooldowns?.[pet.instanceId]) || 0])
        .filter(([, readyAt]) => readyAt > 0)),
      gardenPetIds: Array.isArray(value.gardenPetIds)
        ? [...new Set(value.gardenPetIds.filter((id) => typeof id === "string"
          && (Array.isArray(value.pets) ? value.pets : []).some((pet) => pet && pet.instanceId === id)))].slice(0, 10)
        : (Array.isArray(value.pets) ? value.pets : []).slice(0, 10).map((pet) => pet.instanceId),
      equippedPets: Array.isArray(value.equippedPets) ? value.equippedPets : [],
      produce: value.produce && typeof value.produce === "object" ? value.produce : {},
      version: 3
    };
  }

  const ANIMAL_TYPES = {
    chicken: { cost: 12, product: "egg", interval: 30 * 60 * 1000 },
    cow: { cost: 35, product: "milk", interval: 2 * 60 * 60 * 1000 },
    sheep: { cost: 28, product: "wool", interval: 90 * 60 * 1000 },
    bee: { cost: 24, product: "honey", interval: 75 * 60 * 1000 },
    rabbit: { cost: 20, product: "carrot", interval: 45 * 60 * 1000 }
  };

  async function runFarmActionFirestore(db, uid, operation, extra = {}) {
    const farmRef = db.collection("studyFarms").doc(uid);
    const snap = await farmRef.get();
    let state = farmState(snap.exists ? snap.data() : null);
    const now = Date.now();
    refreshFarmWeather(state, now);
    FARM_CATALOG.applyFarmWeather(state, now);
    if (operation === "plant") {
      const slot = Number(extra.slot);
      const seedId = extra.seedId || (extra.kind === "rare" ? "dragon-fruit" : "carrot");
      const seed = FARM_CATALOG.seeds.find((item) => item.id === seedId);
      if (!seed || !Number.isInteger(slot) || slot < 0 || slot >= 6 || state.plots[slot]) throw new Error("Ô đất hoặc hạt giống chưa sẵn sàng.");
      if ((Number(state.seeds[seedId]) || 0) <= 0) throw new Error("Bạn chưa có hạt giống phù hợp.");
      const petEffects = FARM_CATALOG.combineFarmEffects(
        FARM_CATALOG.activateGardenPetEffects(state, "plant", now),
        FARM_CATALOG.getFarmWeatherEffects(state.weather)
      );
      state.seeds[seedId] -= 1;
      state.plots[slot] = {
        seedId,
        kind: seed.rarity === "common" ? "common" : "rare",
        plantedAt: now,
        wateredAt: FARM_CATALOG.getFarmWeatherConfig(state.weather).autoWater ? now : 0,
        lastSeedAt: now,
        harvestCount: 0,
        growMs: FARM_CATALOG.getCropGrowMs(seed.growMs, petEffects)
      };
    } else if (operation === "water") {
      const slot = Number(extra.slot);
      if (!Number.isInteger(slot) || slot < 0 || slot >= 6) throw new Error("Ô đất này không hợp lệ.");
      const crop = state.plots[slot];
      if (!crop) throw new Error("Không có cây ở ô đất này.");
      if (FARM_CATALOG.isCropExhausted(crop, FARM_CATALOG.seeds.find((item) => item.id === crop.seedId))) {
        throw new Error("Cây đã thu hoạch hết trái; cây vẫn được giữ lại trong ô đất.");
      }
      crop.wateredAt = now;
    } else if (operation === "harvest") {
      const slot = Number(extra.slot);
      if (!Number.isInteger(slot) || slot < 0 || slot >= 6) throw new Error("Ô đất này không hợp lệ.");
      const crop = state.plots[slot];
      const seed = FARM_CATALOG.seeds.find((item) => item.id === crop?.seedId);
      const growTime = Number(crop?.growMs) || seed?.growMs || (crop?.kind === "rare" ? 4 * 60 * 60 * 1000 : 60 * 60 * 1000);
      if (!crop || now - crop.plantedAt < growTime) throw new Error("Cây vẫn đang lớn.");
      if (FARM_CATALOG.isCropExhausted(crop, seed)) throw new Error("Cây đã thu hoạch hết trái; cây vẫn được giữ lại trong ô đất.");
      if (!crop.wateredAt) throw new Error("Cây cần được tưới trước khi thu hoạch.");
      const produce = seed?.id || (crop.kind === "rare" ? "dragon-fruit" : "carrot");
      if ((Number(state.produce[produce]) || 0) >= 999) throw new Error("Kho nông sản này đã đầy, hãy bán bớt trước khi thu hoạch.");
      const petEffects = FARM_CATALOG.combineFarmEffects(
        FARM_CATALOG.activateGardenPetEffects(state, "harvest", now),
        FARM_CATALOG.getFarmWeatherEffects(state.weather)
      );
      state.produce[produce] = Math.min(999, (Number(state.produce[produce]) || 0) + 1);
      const rewards = FARM_CATALOG.applyHarvestPassives(state, produce, petEffects);
      if (rewards.bonusGem) {
        const localProfileData = profile || localProfile();
        localProfileData.gems = Math.min(1_000_000_000, (Number(localProfileData.gems) || 0) + 1);
        profile = localProfileData;
        writeLocal(LOCAL_PROFILE_KEY, localProfileData);
      }
      state.plots[slot] = FARM_CATALOG.nextCropAfterHarvest(
        crop,
        seed,
        now,
        FARM_CATALOG.getCropGrowMs(seed.regrowMs, petEffects)
      );
    } else if (operation === "harvest-all") {
      const petEffects = FARM_CATALOG.combineFarmEffects(
        FARM_CATALOG.getGardenPetEffects(state, "harvest", now),
        FARM_CATALOG.getFarmWeatherEffects(state.weather)
      );
      const result = FARM_CATALOG.harvestReadyCrops(state.plots, state.produce, now, {
        effects: petEffects,
        seeds: state.seeds,
        pets: state.pets,
        gardenPetIds: state.gardenPetIds
      });
      if (!result.harvestedCount) throw new Error("Chưa có cây nào đủ điều kiện thu hoạch tất cả.");
      const localProfileData = profile || localProfile();
      if ((Number(localProfileData.gems) || 0) < FARM_CATALOG.bulkHarvestCost) {
        throw new Error(`Cần ${FARM_CATALOG.bulkHarvestCost} 💎 để thu hoạch tất cả.`);
      }
      FARM_CATALOG.activateGardenPetEffects(state, "harvest", now);
      localProfileData.gems = Math.min(
        1_000_000_000,
        (Number(localProfileData.gems) || 0) - FARM_CATALOG.bulkHarvestCost + result.bonusGems
      );
      profile = localProfileData;
      writeLocal(LOCAL_PROFILE_KEY, localProfileData);
      state.plots = result.plots;
      state.produce = result.produce;
      state.seeds = result.seeds;
      state.pets = result.pets;
    } else if (operation === "buy-animal") {
      const costs = { chicken: 12, cow: 35, sheep: 28, bee: 24, rabbit: 20 };
      if (state.animals.length >= 10) throw new Error("Chuồng đã đủ 10 vật nuôi.");
      const localProfileData = profile || localProfile();
      if ((Number(localProfileData.gems) || 0) < costs[extra.kind]) throw new Error("Chưa đủ kim cương.");
      localProfileData.gems -= costs[extra.kind];
      profile = localProfileData;
      writeLocal(LOCAL_PROFILE_KEY, localProfileData);
      state.animals.push({ id: `${now}-${Math.random()}`, kind: extra.kind, bornAt: now, lastCollectedAt: 0, lastBreedAt: now, happiness: 0 });
    } else if (operation === "collect") {
      const animal = state.animals.find((item) => item.id === extra.animalId);
      const config = animal && ANIMAL_TYPES[animal.kind];
      const last = Number(animal?.lastCollectedAt || animal?.bornAt);
      if (!animal || !config || now - last < config.interval) throw new Error("Nông sản chưa sẵn sàng.");
      const product = { chicken: "egg", cow: "milk", sheep: "wool", bee: "honey", rabbit: "carrot" }[animal.kind];
      state.produce[product] = Math.min(99, (state.produce[product] || 0) + 1);
      animal.lastCollectedAt = now;
    } else if (operation === "care-all") {
      const readyAnimals = state.animals.filter((animal) =>
        now - Number(animal.lastCareAt || 0) >= ANIMAL_CARE_COOLDOWN_MS
      );
      if (!state.animals.length) throw new Error("Bạn chưa có vật nuôi để cho ăn.");
      if (!readyAnimals.length) throw new Error("Đàn vật nuôi đã được cho ăn; hãy quay lại sau nhé.");
      readyAnimals.forEach((animal) => {
        animal.happiness = Math.min(5, (Number(animal.happiness) || 0) + 1);
        animal.lastCareAt = now;
      });
    } else if (operation === "place-pet") {
      const instanceId = String(extra.instanceId || "");
      if (!state.pets.some((item) => item.instanceId === instanceId)) throw new Error("Không tìm thấy pet này trong ba lô.");
      if (state.gardenPetIds.includes(instanceId)) throw new Error("Pet này đang ở trong vườn.");
      if (state.gardenPetIds.length >= 10) throw new Error("Vườn đã đủ 10 pet. Hãy cất một bạn vào ba lô trước nhé.");
      state.gardenPetIds.push(instanceId);
      state.pets = state.pets.map((pet) => pet.instanceId === instanceId ? { ...pet, lastFedAt: now } : pet);
    } else if (operation === "store-pet") {
      const instanceId = String(extra.instanceId || "");
      if (!state.gardenPetIds.includes(instanceId)) throw new Error("Pet này không ở trong vườn.");
      state.gardenPetIds = state.gardenPetIds.filter((id) => id !== instanceId);
    } else if (operation === "swap-garden-pet") {
      const incomingInstanceId = String(extra.incomingInstanceId || "");
      const outgoingInstanceId = String(extra.outgoingInstanceId || "");
      if (!state.pets.some((item) => item.instanceId === incomingInstanceId)) {
        throw new Error("Không tìm thấy pet muốn thả vào vườn trong ba lô.");
      }
      state.gardenPetIds = FARM_CATALOG.swapGardenPet(
        state.gardenPetIds,
        incomingInstanceId,
        outgoingInstanceId
      );
      state.pets = state.pets.map((pet) => pet.instanceId === incomingInstanceId ? { ...pet, lastFedAt: now } : pet);
    } else {
      throw new Error("Thao tác nông trại không hợp lệ.");
    }

    await farmRef.set(state, { merge: true });
    return state;
  }

  function createHub() {
    const roadmap = document.querySelector(".lo-trinh-ca-nhan");
    if (!roadmap || document.getElementById("study-feature-hub")) return;
    const hub = node("section", undefined, "sf-hub");
    hub.id = "study-feature-hub";
    hub.innerHTML = `
      <header class="sf-hub-head"><div><p class="sf-eyebrow">STUDYMAP · HÀNH TRÌNH CỦA BẠN</p><h3>Không gian của mình</h3><p class="sf-hub-subtitle">Hồ sơ, thành tựu và hoạt động học tập</p></div></header>
      <section class="sf-profile-card">
        <div class="sf-profile-hero">
          <div class="sf-avatar-frame"><span class="sf-avatar sf-avatar-default" id="sf-avatar" aria-hidden="true">🎓</span><span class="sf-avatar-pet" id="sf-avatar-pet" aria-label="Pet đồng hành"></span></div>
          <div class="sf-profile-identity"><span class="sf-profile-kicker">HỒ SƠ HỌC TẬP</span><h4 id="sf-profile-name">Học sinh StudyMap</h4><p id="sf-profile-grade">Lớp 6 · Thành viên StudyMap</p><span class="sf-profile-title">✨ Mỗi ngày tiến bộ hơn</span></div>
          <div class="sf-profile-rank" id="sf-profile-rank"><span>🏅</span><small>Đang nỗ lực</small></div>
        </div>
        <div class="sf-stat-row" id="sf-stats"></div>
        <div class="sf-badges" id="sf-badges" aria-label="Thành tựu"></div>
        <details class="sf-profile-settings">
          <summary><span>✏️</span><span>Chỉnh sửa hồ sơ</span><span class="sf-settings-chevron">⌄</span></summary>
          <div class="sf-profile-edit">
            <div class="sf-profile-edit-title"><div><h4>Trang trí hồ sơ</h4><p>Chọn tên, khối lớp, avatar và bạn đồng hành của bạn.</p></div><span>✨</span></div>
            <div class="sf-profile">
              <label>Tên hiển thị<input id="sf-display-name" maxlength="40" autocomplete="nickname" placeholder="Tên bạn muốn mọi người nhìn thấy"></label>
              <small class="sf-moderation-hint">Tên đồng bộ được AI kiểm tra; hồ sơ lưu trên thiết bị dùng bộ lọc tại trình duyệt.</small>
              <label>Khối học<select id="sf-grade"><option value="6">Lớp 6</option><option value="7">Lớp 7</option><option value="8">Lớp 8</option><option value="9">Lớp 9</option></select></label>
              <label>Avatar<select id="sf-avatar-choice"></select></label>
              <label>Pet đồng hành<select id="sf-pet-choice"></select></label>
              <button class="nut-chinh" id="sf-save-profile" type="button">Lưu hồ sơ</button>
            </div>
          </div>
        </details>
      </section>
      <p class="sf-status" id="sf-status" aria-live="polite"></p>
      <button class="sf-farm-entry" id="sf-open-farm" type="button">
        <span class="sf-farm-entry-art" aria-hidden="true"><i>🌤️</i><b>🌱</b><em>🐓</em></span>
        <span class="sf-farm-entry-copy"><small>GÓC THƯ GIÃN · CHĂM CÂY, NUÔI VẬT</small><strong>Khu vườn của mình</strong><span>Gieo hạt, chăm sóc vườn cây và gặp những người bạn nông trại.</span></span>
        <span class="sf-farm-entry-arrow" aria-hidden="true">→</span>
      </button>
      <section class="sf-board-card" id="sf-board-card">
        <header class="sf-section-head">
          <div><span class="sf-section-icon">🏆</span><div><h4>Bảng xếp hạng tuần</h4><p id="sf-board-caption">Điểm được chốt mỗi Thứ Hai.</p></div></div>
          <label class="sf-scope-select"><span class="sf-visually-hidden">Chọn bảng xếp hạng</span><select id="sf-board-scope"><option value="all">Toàn StudyMap</option><option value="6">Lớp 6</option><option value="7">Lớp 7</option><option value="8">Lớp 8</option><option value="9">Lớp 9</option></select></label>
        </header>
        <div class="sf-weekly-reward" id="sf-weekly-reward"></div>
        <div class="sf-podium" id="sf-podium"></div>
        <details class="sf-board-more" id="sf-board-more">
          <summary><span id="sf-board-more-label">Xem các vị trí 4–30</span><span id="sf-board-more-count"></span></summary>
          <ol class="sf-board" id="sf-board"></ol>
          <nav class="sf-board-pages" id="sf-board-pages" aria-label="Điều hướng thứ hạng">
            <button type="button" class="nut-phu" id="sf-board-prev" aria-label="Xem thứ hạng trước">← Trước</button>
            <span id="sf-board-page-label" aria-live="polite"></span>
            <button type="button" class="nut-phu" id="sf-board-next" aria-label="Xem thứ hạng tiếp theo">Tiếp →</button>
          </nav>
        </details>
        <footer class="sf-board-footer"><span>✨ Học đều đặn, tích điểm từng ngày</span><button class="nut-phu" id="sf-refresh-board" type="button">↻ Cập nhật</button></footer>
      </section>
      <details class="sf-panel">
        <summary>✨ Cửa hàng avatar & pet hiếm</summary>
        <div class="sf-panel-body"><p class="sf-wallet" id="sf-wallet"></p><div class="sf-shop-grid" id="sf-shop"></div><div class="sf-limited"><h4>🎁 Quà bí mật theo tuần</h4><p>Phần quà đặc biệt được luân phiên; nội dung bất ngờ chỉ được bật mí khi bạn nhận quà.</p></div></div>
      </details>`;
    roadmap.append(hub);
    const farmPage = node("section", undefined, "sf-farm-page an");
    farmPage.id = "sf-farm-page";
    farmPage.innerHTML = `
      <header class="sf-farm-page-head">
        <button class="sf-back-button" id="sf-back-farm" type="button"><span>←</span> Hồ sơ & hoạt động</button>
        <div class="sf-farm-page-title"><span class="sf-eyebrow">STUDYMAP · GÓC THƯ GIÃN</span><h2>Khu vườn bình yên</h2><p>Một chút chăm sóc mỗi ngày, khu vườn sẽ lớn lên cùng bạn.</p></div>
        <span class="sf-farm-head-art" aria-hidden="true">🌼</span>
      </header>
      <div class="sf-farm-scene" id="sf-farm-scene">
        <div class="sf-farm-sky"><span id="sf-weather"></span><span class="sf-farm-sky-bird">🕊️</span></div>
        <div class="sf-farm-meta" id="sf-farm-meta"></div>
        <div class="sf-garden-title"><span>🌿</span><div><strong>Vườn cây</strong><small>6 ô đất · cây cần thời gian lớn lên</small></div></div>
        <div class="sf-farm-toolbar">
          <label>Hạt đang chọn<div class="sf-seed-picker"><span id="sf-selected-seed-icon" aria-hidden="true"></span><select id="sf-seed-kind" aria-label="Hạt giống đang chọn để gieo"></select></div></label>
          <button class="nut-phu" id="sf-refresh-farm" type="button">↻ Làm mới</button>
        </div>
        <div class="sf-harvest-all-action" id="sf-harvest-all-action"></div>
        <div class="sf-plots" id="sf-plots"></div>
        <section class="sf-incubator" id="sf-incubator" aria-label="Ổ ấp trứng trong vườn"></section>
        <div class="sf-pasture">
          <div class="sf-pasture-label"><span>🐾</span><span>Pet đang ở vườn · tối đa 10 bạn</span><button class="sf-market-toggle" id="sf-toggle-farm-market" type="button" aria-expanded="false" aria-controls="sf-farm-market">💰 Bán pet & cây</button><small id="sf-pasture-count">0/10 pet trong vườn</small></div>
          <div class="sf-pasture-land" aria-label="Pet được thả dạo chơi trong vườn">
            <span class="sf-pasture-fence" aria-hidden="true"></span>
            <span class="sf-pasture-path" aria-hidden="true"></span>
            <span class="sf-pasture-barn" aria-hidden="true">🏡</span>
            <span class="sf-pasture-tree sf-tree-one" aria-hidden="true">🌳</span>
            <span class="sf-pasture-tree sf-tree-two" aria-hidden="true">🌲</span>
            <span class="sf-pasture-cloud sf-cloud-one" aria-hidden="true"></span>
            <span class="sf-pasture-cloud sf-cloud-two" aria-hidden="true"></span>
            <span class="sf-pasture-flower sf-flower-one" aria-hidden="true">🌼</span>
            <span class="sf-pasture-flower sf-flower-two" aria-hidden="true">🌷</span>
            <span class="sf-weather-layer" aria-hidden="true"></span>
            <div class="sf-roaming-animals" id="sf-roaming-animals"></div>
            <div class="sf-pasture-pet-controls" id="sf-pasture-pet-controls" aria-label="Điều khiển pet trong vườn"></div>
            <span class="sf-roaming-companion" id="sf-roaming-companion" aria-label="Pet đồng hành dạo chơi" hidden>
              <span class="sf-companion-shadow" aria-hidden="true"></span>
              <span class="sf-companion-body" aria-hidden="true"><span id="sf-roaming-companion-icon"></span></span>
              <span class="sf-companion-sparkle" aria-hidden="true">✦</span>
            </span>
          </div>
          <p class="sf-pasture-empty" id="sf-pasture-empty">Khu vườn đang chờ những người bạn đầu tiên của bạn.</p>
        </div>
        <div class="sf-barn">
          <div class="sf-garden-title"><span>🐓</span><div><strong>Góc vật nuôi</strong><small>Chuồng nhỏ ấm áp · tối đa 10 bạn</small></div></div>
          <div class="sf-animals" id="sf-animals"></div>
          <div class="sf-animal-toolbar"><label>Chọn bạn mới<select id="sf-animal-kind"><option value="chicken">🐔 Gà · 12 💎</option><option value="cow">🐄 Bò · 35 💎</option><option value="sheep">🐑 Cừu · 28 💎</option><option value="bee">🐝 Ong · 24 💎</option><option value="rabbit">🐇 Thỏ · 20 💎</option></select></label><button class="nut-chinh" id="sf-buy-animal" type="button">Nhận nuôi</button></div>
        </div>
        <section class="sf-farm-market" id="sf-farm-market" aria-label="Thẩm định và bán pet, nông sản" hidden></section>
        <p class="sf-farm-note">🌱 Cây một vụ sẽ hết sau thu hoạch; cây nhiều vụ sẽ mọc lại để bạn hái tiếp. Mỗi tài khoản có xẻng dùng mãi mãi; nhổ cây không hoàn hạt. Tưới nước miễn phí.</p>
        <div class="sf-backpack-dock" id="sf-backpack-dock">
          <button class="sf-backpack-toggle" id="sf-backpack-toggle" type="button" aria-expanded="false" aria-controls="sf-farm-backpack">
            <span aria-hidden="true">🎒</span><span>Ba lô</span><b id="sf-backpack-count">0</b>
          </button>
          <section class="sf-backpack" id="sf-farm-backpack" aria-label="Ba lô nông trại" aria-hidden="true" hidden>
            <header class="sf-backpack-panel-heading">
              <div class="sf-backpack-title"><span class="sf-backpack-icon" aria-hidden="true">🎒</span><div><strong>Ba lô nông trại</strong><small id="sf-backpack-summary">Pet và hạt giống</small></div></div>
              <button class="sf-backpack-close" id="sf-backpack-close" type="button" aria-label="Đóng ba lô">×</button>
            </header>
            <div class="sf-backpack-content" id="sf-backpack-content"></div>
          </section>
        </div>
        <section class="sf-rotating-shop" id="sf-rotating-shop" aria-label="Cửa hàng nông trại"></section>
        <div class="sf-companion-banner"><span id="sf-companion-icon">🐾</span><span id="sf-farm-companion"></span></div>
      </div>`;
    document.body.append(farmPage);
    createSelectOptions();
    document.getElementById("sf-save-profile").addEventListener("click", saveProfile);
    document.getElementById("sf-board-scope").addEventListener("change", () => {
      leaderboardPage = 0;
      setupLeaderboardRealtime();
      void loadLeaderboard();
    });
    document.getElementById("sf-board-prev").addEventListener("click", () => {
      leaderboardPage = Math.max(0, leaderboardPage - 1);
      if (leaderboardSnapshotCache) {
        renderLeaderboardPage(leaderboardSnapshotCache.result.entries);
      }
    });
    document.getElementById("sf-board-next").addEventListener("click", () => {
      const entries = leaderboardSnapshotCache?.result.entries || [];
      const maxPage = Math.max(0, Math.ceil(Math.max(0, entries.length - 3) / LEADERBOARD_PAGE_SIZE) - 1);
      leaderboardPage = Math.min(maxPage, leaderboardPage + 1);
      if (leaderboardSnapshotCache) {
        renderLeaderboardPage(entries);
      }
    });
    document.getElementById("sf-refresh-board").addEventListener("click", () => {
      setupLeaderboardRealtime();
      void loadLeaderboard();
    });
    document.getElementById("sf-open-farm").addEventListener("click", openFarmPage);
    document.getElementById("sf-back-farm").addEventListener("click", closeFarmPage);
    document.getElementById("sf-backpack-toggle").addEventListener("click", toggleFarmBackpack);
    document.getElementById("sf-backpack-close").addEventListener("click", closeFarmBackpack);
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && farmBackpackOpen) closeFarmBackpack();
    });
    document.addEventListener("pointerdown", (event) => {
      const dock = document.getElementById("sf-backpack-dock");
      if (farmBackpackOpen && dock && !dock.contains(event.target)) closeFarmBackpack();
    });
    document.getElementById("sf-toggle-farm-market").addEventListener("click", () => {
      farmMarketOpen = !farmMarketOpen;
      renderFarmMarket();
    });
    ["sf-display-name", "sf-grade", "sf-avatar-choice", "sf-pet-choice"].forEach((id) => {
      document.getElementById(id).addEventListener("input", () => {
        if (id === "sf-display-name") {
          profileNameDirty = true;
          profileNameRevision += 1;
        }
        renderProfilePreview();
      });
      document.getElementById(id).addEventListener("change", renderProfilePreview);
    });
    document.getElementById("sf-refresh-farm").addEventListener("click", loadFarm);
    document.getElementById("sf-seed-kind").addEventListener("change", (event) => {
      selectedFarmSeedId = event.currentTarget.value;
      renderFarmBackpack();
    });
    document.getElementById("sf-buy-animal").addEventListener("click", () => farmAction("buy-animal", {
      kind: document.getElementById("sf-animal-kind").value
    }));
    setupLeaderboardRealtime();
    loadLeaderboard();
    loadWeeklyRewardStatus();
    loadFarm();
    renderProfile();
    renderStats();
    renderShop();
    renderLocalFeedback();
  }

  function createSelectOptions() {
    const avatar = document.getElementById("sf-avatar-choice");
    const pet = document.getElementById("sf-pet-choice");
    Object.entries(AVATARS).forEach(([key, icon]) => {
      const option = node("option", `${icon} ${key === "default" ? "Mặc định" : key}`);
      option.value = key;
      avatar.append(option);
    });
    [["", "Chưa trang bị"], ...Object.entries(PETS)].forEach(([key, icon]) => {
      const option = node("option", key ? `${icon} ${PET_NAMES[key] || key}` : icon);
      option.value = key;
      pet.append(option);
    });
  }

  function openFarmPage() {
    const page = document.getElementById("sf-farm-page");
    if (!page) return;
    document.body.classList.add("sf-farm-screen-active");
    page.classList.remove("an");
    page.setAttribute("aria-label", "Khu vườn của mình");
    if (farmGrowthTimer === null) farmGrowthTimer = window.setInterval(updateCropProgress, 1_000);
    if (farmRefreshTimer === null) farmRefreshTimer = window.setInterval(() => {
      if (document.body.classList.contains("sf-farm-screen-active")) void loadFarm();
    }, 15_000);
    updateCropProgress();
    loadFarm();
  }

  function closeFarmPage() {
    const page = document.getElementById("sf-farm-page");
    if (!page) return;
    closeFarmBackpack();
    document.body.classList.remove("sf-farm-screen-active");
    page.classList.add("an");
    if (farmGrowthTimer !== null) {
      window.clearInterval(farmGrowthTimer);
      farmGrowthTimer = null;
    }
    if (farmRefreshTimer !== null) {
      window.clearInterval(farmRefreshTimer);
      farmRefreshTimer = null;
    }
    document.getElementById("sf-open-farm")?.focus({ preventScroll: true });
  }

  function toggleFarmBackpack() {
    if (farmBackpackOpen) {
      closeFarmBackpack();
      return;
    }
    farmBackpackOpen = true;
    const panel = document.getElementById("sf-farm-backpack");
    const toggle = document.getElementById("sf-backpack-toggle");
    if (panel) {
      panel.hidden = false;
      panel.setAttribute("aria-hidden", "false");
    }
    toggle?.setAttribute("aria-expanded", "true");
    toggle?.classList.add("is-open");
  }

  function closeFarmBackpack() {
    farmBackpackOpen = false;
    const panel = document.getElementById("sf-farm-backpack");
    const toggle = document.getElementById("sf-backpack-toggle");
    if (panel) {
      panel.hidden = true;
      panel.setAttribute("aria-hidden", "true");
    }
    toggle?.setAttribute("aria-expanded", "false");
    toggle?.classList.remove("is-open");
  }

  function localProfile() {
    const saved = readLocal(LOCAL_PROFILE_KEY, {});
    const savedGems = Number(saved.gems);
    const savedDisplayName = saved.displayName || user?.displayName || user?.email || "Học sinh";
    const displayName = hasInappropriateDisplayName(savedDisplayName) ? "Học sinh" : savedDisplayName;
    if (displayName !== saved.displayName) {
      writeLocal(LOCAL_PROFILE_KEY, { ...saved, displayName });
    }
    return {
      displayName,
      grade: saved.grade || document.getElementById("khoi-hoc")?.value || "6",
      avatar: saved.avatar || "default",
      pet: saved.pet || "",
      gems: Number.isFinite(savedGems) ? savedGems : Number(app?.getState?.().gems) || 0,
      points: Number(saved.points) || 0,
      owned: Array.isArray(saved.owned) ? saved.owned : ["default"]
    };
  }

  function renderProfile() {
    if (!document.getElementById("sf-display-name")) return;
    const local = localProfile();
    const current = profile || local;
    if (!profileNameDirty) document.getElementById("sf-display-name").value = current.displayName;
    document.getElementById("sf-grade").value = String(current.grade || "6");
    document.getElementById("sf-avatar-choice").value = current.avatar || "default";
    document.getElementById("sf-pet-choice").value = current.pet || "";
    document.getElementById("sf-avatar").textContent = AVATARS[current.avatar] || AVATARS.default;
    document.getElementById("sf-avatar").classList.toggle("sf-avatar-default", current.avatar === "default");
    renderProfilePreview();
    document.getElementById("sf-save-profile").disabled = Boolean(user && !profile);
    [...document.getElementById("sf-avatar-choice").options].forEach((option) => {
      option.disabled = option.value !== "default" && !(current.owned || []).includes(option.value);
    });
    const basicPets = new Set(["", "cat", "dog", "rabbit", "dragon", "robot"]);
    [...document.getElementById("sf-pet-choice").options].forEach((option) => {
      option.disabled = !basicPets.has(option.value) && !(current.owned || []).includes(option.value);
    });
    renderStats();
    renderShop();
    renderFarmCompanion();
  }

  function renderProfilePreview() {
    const name = document.getElementById("sf-display-name")?.value.trim();
    const grade = document.getElementById("sf-grade")?.value || "6";
    const avatar = document.getElementById("sf-avatar-choice")?.value || "default";
    const pet = document.getElementById("sf-pet-choice")?.value || "";
    const current = profile || localProfile();
    const nameTarget = document.getElementById("sf-profile-name");
    const gradeTarget = document.getElementById("sf-profile-grade");
    const petTarget = document.getElementById("sf-avatar-pet");
    const rankTarget = document.getElementById("sf-profile-rank");
    document.querySelector(".sf-avatar-frame")?.classList.toggle("sf-rainbow-frame", current.frame === "rainbow");
    document.querySelector(".sf-avatar-frame")?.classList.toggle("sf-top-pet-equipped", pet === "top-dragon");
    if (nameTarget) nameTarget.textContent = name || current.displayName || "Học sinh StudyMap";
    if (gradeTarget) gradeTarget.textContent = `Lớp ${grade} · Thành viên StudyMap`;
    if (petTarget) {
      petTarget.textContent = PETS[pet] || "";
      [...petTarget.classList].filter((name) => name.startsWith("sf-avatar-pet-kind-"))
        .forEach((name) => petTarget.classList.remove(name));
      if (pet) petTarget.classList.add(`sf-avatar-pet-kind-${pet.replace(/[^a-z0-9-]/gi, "")}`);
      petTarget.classList.toggle("sf-avatar-pet-rare", pet === "top-dragon");
    }
    if (rankTarget) {
      const rankText = leaderboardRank && leaderboardRank <= 10
        ? `Top ${leaderboardRank}`
        : (Number(current.points) >= 300 ? "Chiến thần luyện tập" : "Đang nỗ lực");
      rankTarget.querySelector("small").textContent = rankText;
    }
    const avatarTarget = document.getElementById("sf-avatar");
    avatarTarget?.classList.toggle("sf-avatar-default", avatar === "default");
    if (avatarTarget && avatarTarget.textContent !== (AVATARS[avatar] || AVATARS.default)) {
      avatarTarget.textContent = AVATARS[avatar] || AVATARS.default;
    }
  }

  function renderStats() {
    const container = document.getElementById("sf-stats");
    if (!container) return;
    const state = app?.getState?.() || {};
    const current = profile || localProfile();
    container.replaceChildren();
    [
      [String(Number(current.points) || 0), "điểm thi đua"],
      [`${Number(current.gems) || 0} 💎`, "kim cương đồng bộ"],
      [`${Number(state.hearts) || 0} ❤️`, "tim ôn tập"],
      [`${Number(state.streak) || 0} ngày`, "chuỗi học"]
    ].forEach(([value, label]) => {
      const card = node("div", undefined, "sf-stat");
      card.append(node("strong", value), node("span", label));
      container.append(card);
    });
    renderBadges();
  }

  function renderBadges(rank = leaderboardRank, scope = leaderboardScope) {
    leaderboardRank = rank;
    leaderboardScope = scope;
    const container = document.getElementById("sf-badges");
    if (!container) return;
    const points = Number((profile || localProfile()).points) || 0;
    const badges = [];
    if (points >= 100) badges.push(["📚", "Học giả chăm chỉ"]);
    if (points >= 300) badges.push(["⚔️", "Chiến thần luyện tập"]);
    if (rank === 1 && scope !== "all") badges.push(["🥇", "Top 1 Khối"]);
    if (rank === 1 && scope === "all") badges.push(["🌟", "Top 1 Toàn StudyMap"]);
    if (rank && rank <= 10) badges.push(["🏆", "Top Cao Xuất Sắc"]);
    if (!badges.length) badges.push(["🌱", "Mầm non tri thức · học để mở khóa"]);
    container.replaceChildren(...badges.map(([icon, title]) => {
      const badge = node("span", `${icon} ${title}`, "sf-badge");
      return badge;
    }));
  }

  function localGrade() {
    return document.getElementById("sf-grade")?.value || document.getElementById("khoi-hoc")?.value || "6";
  }

  function selectMainGrade(grade) {
    const picker = document.getElementById("khoi-hoc");
    if (picker) picker.value = String(grade);
  }

  async function saveProfile() {
    const generation = userGeneration;
    const nameRevision = profileNameRevision;
    const button = document.getElementById("sf-save-profile");
    if (user && accountReadOnlyFallback) {
      showNotice("Đang xem bản sao chỉ đọc vì Firestore hết hạn mức. Chưa thể lưu hồ sơ.", true);
      return;
    }
    const displayName = document.getElementById("sf-display-name").value.trim();
    const grade = localGrade();
    const avatar = document.getElementById("sf-avatar-choice").value;
    const pet = document.getElementById("sf-pet-choice").value;
    if (!displayName) {
      showNotice("Hãy nhập tên hiển thị trước nhé.", true);
      return;
    }
    if (hasInappropriateDisplayName(displayName)) {
      showNotice("Tên hiển thị chưa phù hợp, hãy chọn tên văn minh hơn nhé.", true);
      return;
    }
    button.disabled = true;
    try {
      if (user) {
        const result = await saveProfileThroughBackend({ displayName, grade, avatar, pet });
        if (generation !== userGeneration) return;
        profile = result.profile;
        let authNameSyncFailed = false;
        if (auth?.currentUser && auth.currentUser.displayName !== displayName) {
          try {
            await auth.currentUser.updateProfile({ displayName });
          } catch (error) {
            authNameSyncFailed = true;
            console.warn("Hồ sơ đã lưu nhưng tên Firebase chưa đồng bộ:", error);
          }
        }
        selectMainGrade(grade);
        showNotice(authNameSyncFailed
          ? "Đã lưu tên hiển thị trong StudyMap; tên tài khoản Firebase chưa đồng bộ."
          : "Đã lưu hồ sơ và đồng bộ riêng cho tài khoản Google.");
      } else {
        profile = { ...localProfile(), displayName, grade, avatar, pet };
        writeLocal(LOCAL_PROFILE_KEY, profile);
        selectMainGrade(grade);
        showNotice("Đã lưu hồ sơ trên thiết bị này. Đăng nhập để đồng bộ giữa các thiết bị.");
      }
      if (profileNameRevision === nameRevision) profileNameDirty = false;
      renderProfile();
      app?.setCompanion?.(pet);
      void loadWeeklyRewardStatus();
    } catch (error) {
      if (generation !== userGeneration) return;
      if (error.status === 422 || (error.status === 503 && !error.message.includes("Không kết nối được API StudyMap"))) {
        showNotice(error.message, true);
        return;
      }
      console.error("Không lưu được hồ sơ StudyMap:", error);
      if (user && (!error.status || (error.status === 503 && error.message.includes("Không kết nối được API StudyMap")))) {
        profile = { ...localProfile(), displayName, grade, avatar, pet };
        writeLocal(LOCAL_PROFILE_KEY, profile);
        selectMainGrade(grade);
        app?.setCompanion?.(pet);
        renderProfile();
        showNotice("Backend hồ sơ chưa kết nối; thay đổi đang lưu trên thiết bị này.", true);
      } else {
        showNotice(`${error.message} Hồ sơ cục bộ vẫn được giữ.`, true);
      }
    } finally {
      button.disabled = false;
    }
  }

  async function updateQuickProfile(patch) {
    if (user && accountReadOnlyFallback) {
      showNotice("Đang xem bản sao chỉ đọc vì Firestore hết hạn mức. Chưa thể cập nhật hồ sơ.", true);
      return;
    }
    const generation = userGeneration;
    const hadProfile = Boolean(profile);
    profile = { ...(profile || localProfile()), ...patch };
    if (!user) {
      writeLocal(LOCAL_PROFILE_KEY, profile);
      renderProfile();
      return;
    }
    try {
      if (!hadProfile) {
        const initializedProfile = await api("profile-get", {
          grade: String(profile.grade),
          legacyGems: Number(app?.getState?.().gems) || 0
        });
        if (generation !== userGeneration) return;
        if (initializedProfile.readOnlyFallback) {
          profileReadOnlyFallback = true;
          accountReadOnlyFallback = profileReadOnlyFallback || farmReadOnlyFallback;
          showNotice("Đang xem hồ sơ dự phòng từ Supabase ở chế độ chỉ đọc. Chưa thể cập nhật hồ sơ khi Firestore hết hạn mức.", true);
          return;
        }
        profile = initializedProfile.profile;
        profile = { ...profile, ...patch };
      }
      const result = await saveProfileThroughBackend({
        displayName: profile.displayName,
        grade: String(profile.grade),
        avatar: profile.avatar,
        pet: profile.pet || ""
      });
      if (generation !== userGeneration) return;
      profile = result.profile;
      const state = app?.getState?.();
      if (state && Number.isFinite(Number(profile.gems))) {
        state.gems = Math.max(0, Number(profile.gems));
        app.saveState(state);
      }
      let petWelcomeRewardClaimed = false;
      if (profile.pet && profile.petSelectionRewardEligible === true) {
        const reward = await api("claim-pet-welcome-reward");
        if (generation !== userGeneration) return;
        const gems = Number(reward.gems);
        if (!Number.isFinite(gems) || gems < 0) {
          throw new Error("Máy chủ trả về số dư kim cương không hợp lệ.");
        }
        profile.gems = Math.floor(gems);
        profile.petSelectionRewardEligible = false;
        profile.petSelectionRewardClaimed = true;
        petWelcomeRewardClaimed = Boolean(reward.claimed);
        if (state) {
          state.gems = profile.gems;
          app.saveState(state);
        }
      }
      renderProfile();
      showNotice(petWelcomeRewardClaimed
        ? "Hồ sơ đã cập nhật; kim cương thưởng chọn pet đã đồng bộ lên máy chủ."
        : "Hồ sơ đã được cập nhật và bảng xếp hạng đã đồng bộ.");
      void loadWeeklyRewardStatus();
      return profile;
    } catch (error) {
      if (generation !== userGeneration) return;
      console.error("Không đồng bộ được cập nhật hồ sơ nhanh:", error);
      if (error.message.includes("chưa được cấu hình") || error.message.includes("Không kết nối được")) {
        writeLocal(LOCAL_PROFILE_KEY, profile);
        showNotice("Backend hồ sơ chưa kết nối; thay đổi đang lưu trên thiết bị này.", true);
      } else {
        showNotice(error.message, true);
      }
      return null;
    }
  }
  function gradeChanged(grade) {
    const validGrade = String(grade);
    if (!["6", "7", "8", "9"].includes(validGrade)) return;
    const picker = document.getElementById("sf-grade");
    if (picker) picker.value = validGrade;
    void updateQuickProfile({ grade: validGrade });
  }

  function petChanged(pet) {
    const picker = document.getElementById("sf-pet-choice");
    if (picker) picker.value = pet;
    return updateQuickProfile({ pet });
  }

  async function claimDailyLoginReward() {
    if (!user || accountReadOnlyFallback) return false;
    const generation = userGeneration;
    try {
      const result = await api("claim-login-reward");
      if (generation !== userGeneration || !user) return false;
      const gems = Number(result.gems);
      if (!Number.isFinite(gems) || gems < 0) {
        throw new Error("Máy chủ trả về số dư kim cương không hợp lệ.");
      }
      if (profile) profile.gems = Math.floor(gems);
      const state = app?.getState?.();
      if (state) {
        if (result.claimed && state.loginRewardDate !== result.day) {
          state.food = Math.max(0, Number(state.food) || 0) + 5;
        }
        state.loginRewardDate = result.day;
        state.gems = Math.floor(gems);
        app.saveState(state);
      }
      if (Number.isInteger(result.hearts)) app?.setHeartCount?.(result.hearts);
      renderProfile();
      renderStats();
      renderShop();
      if (result.claimed) showNotice("Quà đăng nhập hôm nay đã nhận: +5 💎 và hồi đầy 5 ❤️.");
      return Boolean(result.claimed);
    } catch (error) {
      if (generation !== userGeneration) return false;
      console.error("Không nhận được thưởng đăng nhập từ máy chủ:", error);
      showNotice(`Chưa xác nhận được thưởng đăng nhập; số dư máy chủ được giữ nguyên. ${error.message}`, true);
      return false;
    }
  }

  async function setUser(nextUser) {
    const generation = ++userGeneration;
    profileNameDirty = false;
    profileNameRevision += 1;
    leaderboardRequestSequence += 1;
    farmRequestSequence += 1;
    stopPocketBaseRealtime();
    pocketbaseEnabled = false;
    user = nextUser || null;
    accountReadOnlyFallback = false;
    profileReadOnlyFallback = false;
    farmReadOnlyFallback = false;
    auth = currentAuth();
    profile = null;
    renderProfile();
    if (!user) {
      stopAccountPolling();
      profile = localProfile();
      renderProfile();
      await Promise.all([loadLeaderboard(), loadWeeklyRewardStatus()]);
      await loadFarm();
      return;
    }
    showNotice("Đang tải hồ sơ và phần thưởng đồng bộ…");
    try {
      const result = await api("profile-get", {
        grade: document.getElementById("khoi-hoc")?.value || "6",
        legacyGems: app?.getState?.().gems || 0
      });
      if (generation !== userGeneration) return;
      profile = result.profile;
      profileReadOnlyFallback = Boolean(result.readOnlyFallback);
      accountReadOnlyFallback = profileReadOnlyFallback || farmReadOnlyFallback;
      const gradeSelect = document.getElementById("khoi-hoc");
      if (gradeSelect && ["6", "7", "8", "9"].includes(String(profile.grade))) {
        gradeSelect.value = String(profile.grade);
      }
      if (!result.readOnlyFallback && !profile.pet && app?.getState?.().pet) {
        profile.pet = app.getState().pet;
        await updateQuickProfile({ pet: profile.pet });
        if (generation !== userGeneration) return;
      } else {
        app?.setCompanion?.(profile.pet);
      }
      const state = app?.getState?.();
      if (state && Number.isFinite(Number(profile.gems))) {
        state.gems = Math.max(0, Number(profile.gems));
        app.saveState(state);
      }
      renderProfile();
      showNotice(result.readOnlyFallback
        ? `Đang xem bản sao hồ sơ chỉ đọc từ ${result.source === "pocketbase" ? "PocketBase" : "Supabase"}. Tạm khóa giao dịch cho đến khi Firestore hoạt động.`
        : "Hồ sơ, điểm học tập và vật phẩm đã được đồng bộ riêng.", Boolean(result.readOnlyFallback));
    } catch (error) {
      if (generation !== userGeneration) return;
      console.error("Không tải được hồ sơ đồng bộ:", error);
      profile = localProfile();
      renderProfile();
      showNotice(`Không kết nối được hồ sơ đám mây: ${error.message} Dữ liệu cục bộ vẫn dùng được.`, true);
    }
    await Promise.all([loadLeaderboard(), loadWeeklyRewardStatus(), loadFarm(), refreshPublicFeedback()]);
    if (generation !== userGeneration || !user) return;
    startAccountPolling();
    if (await enablePocketBase()) await setupPocketBaseRealtime(user);
    else setupProfileRealtime(user.uid);
  }

  function setupProfileRealtime(uid) {
    if (!uid || !window.firebase?.firestore) return;
    try {
      const db = window.firebase.firestore();
      profileUnsubscribe = db.collection("studyProfiles").doc(uid).onSnapshot((snapshot) => {
        if (!user || user.uid !== uid || !snapshot.exists) return;
        profile = snapshot.data();
        const state = app?.getState?.();
        if (state && Number.isFinite(Number(profile.gems))) {
          state.gems = Math.max(0, Number(profile.gems));
          app.saveState(state);
        }
        app?.setCompanion?.(profile.pet);
        renderProfile();
        renderStats();
        renderShop();
        renderFarmCompanion();
      }, (error) => {
        console.error("Không thiết lập được lắng nghe hồ sơ real-time:", error);
        showNotice(`Không thể cập nhật hồ sơ trực tiếp: ${error.message}`, true);
      });
    } catch (error) {
      console.error("Không đăng ký được lắng nghe hồ sơ real-time:", error);
      showNotice(`Không thể theo dõi hồ sơ trực tiếp: ${error.message}`, true);
    }
  }

  async function claimReward(kind, proof) {
    if (kind !== "answer") throw new Error("Loại phần thưởng không được hỗ trợ.");
    if (!user) {
      const local = localProfile();
      local.points += 2;
      writeLocal(LOCAL_PROFILE_KEY, local);
      profile = local;
      farm = farm || readLocal(LOCAL_FARM_KEY, defaultFarm());
      farm.petFood = Math.min(999, Math.max(0, Number(farm.petFood) || 0) + 1);
      writeLocal(LOCAL_FARM_KEY, farm);
      if (document.body.classList.contains("sf-farm-screen-active")) renderFarm();
      renderStats();
      return;
    }
    const generation = userGeneration;
    const attemptId = crypto.randomUUID();
    try {
      const request = rewardQueue.then(() => generation === userGeneration
        ? api("answer-submit", { proof, attemptId })
        : null);
      rewardQueue = request.catch(() => null);
      const result = await request;
      if (!result || generation !== userGeneration) return;
      if (profile) {
        profile.points = Number(result.points) || 0;
        profile.gems = Number(result.gems) || 0;
      }
      const state = app?.getState?.();
      if (state) {
        state.gems = Number(result.gems) || 0;
        if (Number.isInteger(result.answerCount)) state.dailyCorrect = result.answerCount;
        app.saveState(state);
      }
      if (result.farmSeeds) {
        if (farm) {
          farm.seeds = { ...farm.seeds, ...result.farmSeeds };
          renderFarm();
        } else {
          void loadFarm();
        }
        if (Number.isInteger(result.petFood)) {
          if (farm) {
            farm.petFood = result.petFood;
            if (document.body.classList.contains("sf-farm-screen-active")) renderFarm();
          } else {
            void loadFarm();
          }
        }
      }
      renderStats();
      renderShop();
      if (result.claimed) {
        const foodNotice = result.foodGranted ? " +1 🍎 thức ăn cho pet trong vườn." : "";
        loadLeaderboard();
        showNotice(result.lessonRewardClaimed && result.seedGranted
          ? `Đáp án đã được máy chủ xác minh: +2 điểm thi đua, kim cương và 1 hạt giống thường cho ngày học hôm nay.${foodNotice}`
          : result.lessonRewardClaimed
            ? `Đáp án đã được máy chủ xác minh: +2 điểm thi đua, phần thưởng học tập và chuỗi ngày đã đồng bộ.${foodNotice}`
          : `Bạn vừa nhận +2 điểm thi đua và kim cương. Cảm ơn bạn đã chăm chỉ!${foodNotice}`);
      } else if (result.capped) {
        showNotice("Bạn đã nhận đủ phần thưởng học tập trong ngày. Ngày mai mình tiếp tục nhé.");
      }
    } catch (error) {
      if (generation !== userGeneration) return;
      console.error("Không ghi nhận được phần thưởng học tập:", error);
      showNotice(`Không đồng bộ được phần thưởng: ${error.message}. Tiến độ trên thiết bị vẫn được giữ.`, true);
    }
  }

  async function purchaseLegacy(type, cost) {
    const generation = userGeneration;
    const prices = { heart: 8, shield: 25, food: 10 };
    if (prices[type] !== Number(cost)) throw new Error("Vật phẩm cửa hàng không hợp lệ.");
    let balance;
    if (user) {
      try {
        const result = await api("game-purchase", { type, cost });
        balance = Number(result.gems) || 0;
        if (profile) profile.gems = balance;
      } catch (error) {
        if (generation !== userGeneration) return false;
        if (!error.message.includes("Chưa kết nối Firebase")) throw error;
        const local = profile || localProfile();
        const state = app?.getState?.();
        local.gems = Math.max(Number(local.gems) || 0, Number(state?.gems) || 0);
        if (local.gems < cost) throw new Error("Chưa đủ kim cương.");
        balance = local.gems - cost;
        local.gems = balance;
        profile = local;
        writeLocal(LOCAL_PROFILE_KEY, local);
        showNotice("Backend cửa hàng chưa kết nối; giao dịch chỉ được lưu trên thiết bị này.", true);
      }
    } else {
      const local = profile || localProfile();
      const state = app?.getState?.();
      local.gems = Math.max(Number(local.gems) || 0, Number(state?.gems) || 0);
      if (local.gems < cost) throw new Error("Chưa đủ kim cương.");
      balance = local.gems - cost;
      local.gems = balance;
      profile = local;
      writeLocal(LOCAL_PROFILE_KEY, local);
    }
    if (generation !== userGeneration) return false;
    const state = app?.getState?.();
    if (state) {
      state.gems = balance;
      app.saveState(state);
    }
    renderProfile();
    const legacyNames = { heart: "1 tim", shield: "Khiên chuỗi", food: "5 phần thức ăn" };
    showPurchaseCelebration(legacyNames[type] || "Vật phẩm cửa hàng", type === "heart" ? "❤️" : type === "shield" ? "🛡️" : "🍎", document.activeElement, "Đã mua thành công!");
    return true;
  }

  function setupLeaderboardRealtime() {
    const scopeSelect = document.getElementById("sf-board-scope");
    if (!scopeSelect) return false;
    const scope = scopeSelect.value;
    const week = weekKey();
    const listenerKey = `${week}_${scope}`;
    if (leaderboardUnsubscribe && leaderboardListenerKey === listenerKey) return true;
    if (leaderboardListenerKey && leaderboardListenerKey.split("_")[0] !== week) {
      leaderboardPage = 0;
    }
    leaderboardUnsubscribe?.();
    clearInterval(leaderboardRefreshTimer);
    leaderboardUnsubscribe = null;
    leaderboardListenerKey = listenerKey;
    leaderboardSnapshotCache = null;
    const refresh = () => {
      if (document.getElementById("sf-board-scope")?.value === scope) {
        void loadLeaderboardFromApi(scope);
      }
    };
    const unsubscribeListeners = [];
    const supabase = getSupabaseClient();
    if (supabase) {
      const channel = supabase.channel(`leaderboard:${listenerKey}`)
        .on("postgres_changes", {
          event: "*",
          schema: "public",
          table: "study_leaderboard_entries",
          filter: `week_start=eq.${week}`
        }, refresh)
        .subscribe((status) => {
          if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
            console.warn("Supabase realtime bảng xếp hạng bị gián đoạn; sẽ kiểm tra định kỳ.");
          }
        });
      unsubscribeListeners.push(() => { void supabase.removeChannel(channel); });
    }
    leaderboardUnsubscribe = () => unsubscribeListeners.forEach((unsubscribe) => unsubscribe());
    leaderboardRefreshTimer = setInterval(() => {
      if (document.visibilityState === "visible") refresh();
    }, LEADERBOARD_REFRESH_INTERVAL_MS);
    refresh();
    return true;
  }

  function renderLeaderboard(result, scope) {
    const list = document.getElementById("sf-board");
    const podium = document.getElementById("sf-podium");
    if (!list || !podium) return;
    result = {
      ...result,
      entries: result.entries.map((entry) => ({
        ...entry,
        displayName: hasInappropriateDisplayName(entry.displayName)
          ? "Học sinh StudyMap"
          : entry.displayName
      }))
    };
    const signature = JSON.stringify([weekKey(), scope, result]);
    if (signature === leaderboardRenderedSignature) return;
    leaderboardRenderedSignature = signature;
    list.replaceChildren();
    podium.replaceChildren();
    const moreLabel = document.getElementById("sf-board-more-label");
    const moreCount = document.getElementById("sf-board-more-count");
    const morePositions = Math.max(0, result.entries.length - 3);
    if (moreLabel) moreLabel.textContent = morePositions ? "Các vị trí tiếp theo trong Top 30" : "Xem các vị trí tiếp theo";
    if (moreCount) moreCount.textContent = morePositions ? `${morePositions} bạn` : "chưa có";
    const caption = document.getElementById("sf-board-caption");
    if (caption) {
      const participantCount = result.entries.length >= 30 ? "Top 30" : `${result.entries.length} bạn`;
      const weekLabel = result.week
        ? ` · tuần bắt đầu ${new Date(`${result.week}T00:00:00`).toLocaleDateString("vi-VN")}`
        : "";
      const cutoffLabel = result.weekEndsAt
        ? ` · chốt ${new Intl.DateTimeFormat("vi-VN", {
          timeZone: "Asia/Ho_Chi_Minh",
          weekday: "long",
          hour: "2-digit",
          minute: "2-digit"
        }).format(new Date(result.weekEndsAt))} (giờ VN)`
        : "";
      caption.textContent = result.entries.length
        ? `${participantCount} đã tích điểm${weekLabel}${cutoffLabel}`
        : `Chưa có người tích điểm${weekLabel}${cutoffLabel}`;
    }
    const topEntries = result.entries.slice(0, 3).map((entry, index) => ({ entry, rank: index + 1 }));
    const podiumOrder = [topEntries[1], topEntries[0], topEntries[2]].filter(Boolean);
    podiumOrder.forEach(({ entry, rank }) => {
      const card = node("article", undefined, `sf-podium-card sf-podium-${rank}${entry.uid === user?.uid ? " sf-board-me" : ""}`);
      const medal = node("span", ["🥇", "🥈", "🥉"][rank - 1], "sf-podium-medal");
      const avatar = node("span", AVATARS[entry.avatar] || "🎓", `sf-podium-avatar${entry.frame === "rainbow" ? " sf-rainbow-frame" : ""}`);
      const pet = PETS[entry.pet];
      if (pet) avatar.append(node("small", pet, `sf-podium-pet${entry.pet === "top-dragon" ? " sf-podium-pet-rare" : ""}`));
      const identity = node("span", undefined, "sf-podium-name");
      const prize = scope === "all" ? "Thi đua tuần" : rank === 1 ? "Hạt hiếm" : "Hạt thường";
      identity.append(node("strong", entry.displayName), node("small", `Lớp ${entry.grade} · ${prize}`));
      card.append(medal, avatar, identity, node("strong", `${entry.points} điểm`, "sf-podium-points"));
      podium.append(card);
    });
    renderLeaderboardPage(result.entries);
    renderBadges(result.entries.findIndex((entry) => entry.uid === user?.uid) + 1 || null, scope);
    if (!result.entries.length) podium.append(node("p", "Bảng xếp hạng đang chờ những lượt học đầu tiên.", "sf-empty"));
  }

  function renderLeaderboardPage(entries) {
    const list = document.getElementById("sf-board");
    if (!list) return;
    list.replaceChildren();
    const remainingEntries = entries.slice(3);
    const pageCount = Math.max(1, Math.ceil(remainingEntries.length / LEADERBOARD_PAGE_SIZE));
    list.classList.toggle("sf-board-paged", pageCount > 1);
    leaderboardPage = Math.min(leaderboardPage, pageCount - 1);
    const pageStart = leaderboardPage * LEADERBOARD_PAGE_SIZE;
    const visibleEntries = remainingEntries.slice(pageStart, pageStart + LEADERBOARD_PAGE_SIZE);
    visibleEntries.forEach((sourceEntry, index) => {
      const entry = {
        ...sourceEntry,
        displayName: hasInappropriateDisplayName(sourceEntry.displayName)
          ? "Học sinh StudyMap"
          : sourceEntry.displayName
      };
      const rank = pageStart + index + 4;
      const item = node("li", undefined, entry.uid === user?.uid ? "sf-board-me" : "");
      const icon = node("span", undefined, `sf-board-avatar${entry.frame === "rainbow" ? " sf-rainbow-frame" : ""}${entry.pet === "top-dragon" ? " sf-board-avatar-rare" : ""}`);
      icon.append(node("span", AVATARS[entry.avatar] || "🎓", "sf-board-avatar-main"));
      if (PETS[entry.pet]) {
        icon.append(node("small", PETS[entry.pet], `sf-board-pet${entry.pet === "top-dragon" ? " sf-board-pet-rare" : ""}`));
      }
      const name = node("span", undefined, "sf-board-name");
      name.append(node("strong", entry.displayName), node("small", `Lớp ${entry.grade}`));
      item.append(node("b", `#${rank}`, "sf-rank"), icon, name, node("strong", `${entry.points} điểm`, "sf-points"));
      list.append(item);
    });
    if (!remainingEntries.length) list.append(node("li", "Chưa có thêm thứ hạng. Bảng sẽ tự cập nhật khi có thêm người tích điểm.", "sf-empty"));
    const pageControls = document.getElementById("sf-board-pages");
    const previousPage = document.getElementById("sf-board-prev");
    const nextPage = document.getElementById("sf-board-next");
    const pageLabel = document.getElementById("sf-board-page-label");
    if (pageControls) pageControls.hidden = pageCount <= 1;
    if (previousPage) previousPage.disabled = leaderboardPage === 0;
    if (nextPage) nextPage.disabled = leaderboardPage >= pageCount - 1;
    if (pageLabel) {
      const firstRank = pageStart + 4;
      const lastRank = Math.min(pageStart + LEADERBOARD_PAGE_SIZE + 3, entries.length);
      pageLabel.textContent = remainingEntries.length
        ? `Hạng ${firstRank}–${lastRank} · trang ${leaderboardPage + 1}/${pageCount}`
        : "Chưa có thêm vị trí";
    }
  }

  async function loadLeaderboard() {
    const list = document.getElementById("sf-board");
    if (!list) return;
    const scope = document.getElementById("sf-board-scope").value;
    const listenerReady = setupLeaderboardRealtime();
    const listenerKey = `${weekKey()}_${scope}`;
    if (listenerReady) {
      if (leaderboardSnapshotCache?.key === listenerKey) {
        renderLeaderboard(leaderboardSnapshotCache.result, scope);
      }
      return;
    }
    return loadLeaderboardFromApi(scope);
  }

  async function loadLeaderboardFromApi(scope) {
    const list = document.getElementById("sf-board");
    const podium = document.getElementById("sf-podium");
    if (!list || !podium || leaderboardRequestsInFlight.has(scope)) return;
    leaderboardRequestsInFlight.add(scope);
    const requestedWeek = weekKey();
    const sequence = ++leaderboardRequestSequence;
    try {
      const result = await api("leaderboard", { scope }, true);
      if (!result) throw new Error("Bảng xếp hạng chưa có nguồn dữ liệu khả dụng.");
      if (sequence !== leaderboardRequestSequence) return;
      if (weekKey() !== requestedWeek || (result.week && result.week !== requestedWeek)) return;
      leaderboardSnapshotCache = { key: `${requestedWeek}_${scope}`, result };
      writeLocal(`studymap-leaderboard-cache-v1:${requestedWeek}_${scope}`, result);
      renderLeaderboard(result, scope);
    } catch (error) {
      if (sequence !== leaderboardRequestSequence) return;
      console.error("Không tải được bảng xếp hạng:", error);
      if (weekKey() !== requestedWeek) return;
      const cacheKey = `studymap-leaderboard-cache-v1:${requestedWeek}_${scope}`;
      const cached = readLocal(cacheKey, null);
      if (cached && Array.isArray(cached.entries)) {
        leaderboardSnapshotCache = { key: `${requestedWeek}_${scope}`, result: cached };
        renderLeaderboard(cached, scope);
        return;
      }
      const local = localProfile();
      leaderboardRenderedSignature = "";
      podium.replaceChildren();
      const moreLabel = document.getElementById("sf-board-more-label");
      const moreCount = document.getElementById("sf-board-more-count");
      if (moreLabel) moreLabel.textContent = "Thứ hạng tạm thời không khả dụng";
      if (moreCount) moreCount.textContent = "";
      list.classList.remove("sf-board-paged");
      list.replaceChildren(node("li", user
        ? "Bảng liên tài khoản chưa kết nối được. Điểm của bạn vẫn được giữ ở hồ sơ."
        : "Đăng nhập để tham gia bảng xếp hạng đồng bộ.", "sf-empty"));
      if (local.points > 0) list.append(node("li", `${local.displayName} · ${local.points} điểm trên thiết bị này`, "sf-empty"));
    } finally {
      leaderboardRequestsInFlight.delete(scope);
      if (weekKey() !== requestedWeek && document.visibilityState === "visible") {
        const currentScope = document.getElementById("sf-board-scope")?.value;
        if (currentScope) {
          setupLeaderboardRealtime();
          void loadLeaderboardFromApi(currentScope);
        }
      }
    }
  }

  async function loadWeeklyRewardStatus() {
    const panel = document.getElementById("sf-weekly-reward");
    if (!panel) return null;
    const requestSequence = ++weeklyRewardRequestSequence;
    scheduleWeeklyRewardStatusRefresh();
    panel.hidden = false;
    panel.replaceChildren();
    panel.append(node("strong", "🎁 Quà tuần trước"));
    if (!user) {
      panel.append(node("span", "Đăng nhập Google để xem và nhận quà tuần trước.", "sf-weekly-reward-note"));
      return null;
    }
    try {
      const status = await api("weekly-reward-status");
      if (requestSequence !== weeklyRewardRequestSequence) return null;
      const awards = Array.isArray(status.awards)
        ? status.awards
        : [{ ...status, scope: "grade" }];

      let renderedAwardCount = 0;
      let claimedAwardCount = 0;
      for (const award of awards) {
        if (award.claimed) {
          claimedAwardCount += 1;
          continue;
        }
        if (!award.rank || award.rank > 3 || (award.canClaim === false && !award.blockedReason)) continue;
        renderedAwardCount += 1;
        const scope = award.scope === "all" ? "all" : "grade";
        const entry = node("div", undefined, "sf-weekly-reward-entry");
        entry.dataset.weeklyScope = scope;
        if (scope === "grade") entry.dataset.weeklyGrade = String(award.grade || status.grade || profile?.grade || "");
        const content = node("div", undefined, "sf-weekly-reward-copy");
        const title = scope === "all"
          ? `🌐 Top ${award.rank} toàn StudyMap`
          : `🎓 Top ${award.rank} khối ${award.grade || status.grade || profile?.grade || ""}`;
        content.append(node("strong", title));
        const button = node("button", "", "sf-weekly-claim");
        button.type = "button";
        button.dataset.weeklyScope = scope;
        if (scope === "grade") button.dataset.weeklyGrade = String(award.grade || status.grade || profile?.grade || "");

        if (award.rank && award.rank <= 3) {
          const seedName = FARM_CATALOG.seeds.find((seed) => seed.id === award.award)?.name;
          const eggName = FARM_CATALOG.eggs.find((egg) => egg.id === award.egg)?.name;
          const petChanceText = award.petAvailable ? ` · Pet ${award.petChancePercent}%` : "";
          content.append(node("span",
            `${seedName || "1 hạt giống"}${eggName ? ` · ${eggName}` : ""}${petChanceText}${award.blockedReason ? ` · ${award.blockedReason}` : ""}`));
          button.textContent = award.blockedReason ? "Kho đầy" : `Nhận Top ${award.rank}`;
          button.addEventListener("click", award.blockedReason
            ? () => { void loadWeeklyRewardStatus(); }
            : () => { void claimWeeklyReward(scope, award.grade); }, { once: true });
        } else {
          continue;
        }
        entry.append(content, button);
        panel.append(entry);
      }
      if (renderedAwardCount === 0) {
        if (claimedAwardCount > 0) {
          panel.replaceChildren();
          panel.hidden = true;
        } else {
          panel.append(node("span", "Tuần trước bạn không thuộc Top 3 nên không có quà thưởng.", "sf-weekly-reward-note"));
        }
      }
      return status;
    } catch (error) {
      if (requestSequence !== weeklyRewardRequestSequence) return null;
      console.error("Không tải được trạng thái quà tuần:", error);
      const entry = node("div", undefined, "sf-weekly-reward-entry");
      const content = node("div", undefined, "sf-weekly-reward-copy");
      content.append(node("span", error.message));
      const button = node("button", "↻ Thử tải quà tuần", "sf-weekly-claim");
      button.type = "button";
      button.addEventListener("click", () => { void loadWeeklyRewardStatus(); }, { once: true });
      entry.append(content, button);
      panel.append(entry);
      return null;
    }
  }

  function scheduleWeeklyRewardStatusRefresh() {
    if (weeklyRewardRefreshTimer !== null) window.clearTimeout(weeklyRewardRefreshTimer);
    const nextWeekStart = new Date(`${weekKey()}T00:00:00.000Z`);
    nextWeekStart.setUTCDate(nextWeekStart.getUTCDate() + 7);
    weeklyRewardRefreshTimer = window.setTimeout(() => {
      weeklyRewardRefreshTimer = null;
      void loadWeeklyRewardStatus();
      void loadLeaderboard();
    }, Math.max(1000, nextWeekStart.getTime() - Date.now() + 1000));
  }

  async function claimWeeklyReward(scope = "grade", grade = profile?.grade || "6") {
    const panel = document.getElementById("sf-weekly-reward");
    const gradeKey = String(grade || profile?.grade || "6");
    const gradeSelector = scope === "all" ? "" : `[data-weekly-grade="${gradeKey}"]`;
    const buttonSelector = `.sf-weekly-claim[data-weekly-scope="${scope}"]${gradeSelector}`;
    const button = panel?.querySelector(buttonSelector);
    if (!button) return;
    button.disabled = true;
    button.textContent = "Đang nhận quà...";
    let result;
    try {
      result = await api("claim-weekly-reward", {
        scope,
        ...(scope === "grade" ? { grade: gradeKey } : {})
      });
    } catch (error) {
      console.error("Không nhận được quà tuần:", error);
      const refreshedStatus = await loadWeeklyRewardStatus();
      const alreadyClaimed = refreshedStatus?.awards?.some((award) => award.claimed
        && award.scope === scope
        && (scope === "all" || String(award.grade) === gradeKey));
      if (alreadyClaimed) {
        showNotice("Quà tuần đã được ghi nhận trên máy chủ. Mình đã cập nhật lại trạng thái nhận quà.");
        return;
      }
      showNotice(error.message, true);
      return;
    }
    const seedName = FARM_CATALOG.seeds.find((seed) => seed.id === result.award)?.name || "hạt giống";
    const eggName = FARM_CATALOG.eggs.find((egg) => egg.id === result.egg)?.name;
    const petName = PET_NAMES[result.petAwardId];
    const rewards = [
      seedName,
      ...(result.eggAwarded && eggName ? [eggName] : []),
      ...(petName ? [`pet ${petName}`] : []),
      ...(result.rainbowUnlocked ? ["khung cầu vồng"] : [])
    ];
    const category = scope === "all" ? "toàn StudyMap" : `khối ${gradeKey}`;
    showNotice(`🎉 Quà Top ${result.rank} ${category} đã được trao: ${rewards.join(", ")}.`);
    weeklyRewardRequestSequence += 1;
    const claimedGradeSelector = scope === "all" ? "" : `[data-weekly-grade="${gradeKey}"]`;
    const claimedEntry = panel?.querySelector(
      `.sf-weekly-reward-entry[data-weekly-scope="${scope}"]${claimedGradeSelector}`
    );
    claimedEntry?.remove();
    if (panel && !panel.querySelector(".sf-weekly-reward-entry")) {
      panel.replaceChildren();
      panel.hidden = true;
    }
    try {
      if (result.profile) {
        profile.owned = result.profile.owned || profile.owned || ["default"];
        profile.petCopies = result.profile.petCopies || profile.petCopies || {};
        profile.frame = result.profile.frame || "";
      }
      farm = result.farm;
      await loadFarm();
      renderProfile();
      renderStats();
      renderShop();
      await loadLeaderboard();
    } catch (error) {
      console.error("Quà tuần đã được trao nhưng giao diện chưa làm mới được:", error);
      showNotice("Quà tuần đã được trao thành công. Nếu kho chưa hiện quà, hãy tải lại trang.");
    }
  }

  function renderShop() {
    const shop = document.getElementById("sf-shop");
    if (!shop) return;
    const current = profile || localProfile();
    document.getElementById("sf-wallet").textContent = `Số dư: ${Number(current.gems) || 0} 💎 · Điểm học: ${Number(current.points) || 0}`;
    const products = [
      ["avatar-sunrise", "🌅", "Avatar Bình minh", 35, "avatar"],
      ["avatar-comet", "☄️", "Avatar Sao chổi", 55, "avatar"],
      ["avatar-lotus", "🌷", "Avatar Hoa sen", 75, "avatar"],
      ["avatar-phoenix", "🔥", "Avatar Phượng hoàng", 140, "avatar"],
      ["pet-owl", "🦉", "Pet Cú học giả", 600, "pet"],
      ["pet-fox", "🦊", "Pet Cáo tinh anh", 950, "pet"],
      ["pet-moon-cat", "🐈‍⬛", "Pet Mèo ánh trăng", 1500, "pet"]
    ];
    const listedPets = new Set(products
      .filter(([, , , , kind]) => kind === "pet")
      .map(([id]) => id.replace(/^pet-/, "")));
    (current.owned || []).filter((pet) => COLLECTIBLE_PET_IDS.has(pet) && !listedPets.has(pet)).forEach((pet) => {
      const config = FARM_CATALOG.pets.find((item) => item.id === pet);
      if (config) products.push([`pet-${pet}`, config.icon, `Pet ${PET_NAMES[pet] || config.name}`, 0, "pet"]);
    });
    const collectiblePets = (current.owned || []).filter((value) => COLLECTIBLE_PET_IDS.has(value));
    const totalPetCopies = collectiblePets.reduce((total, pet) => total + petCopies(current, pet), 0);
    document.getElementById("sf-wallet").textContent += ` · Bộ sưu tập pet ${collectiblePets.length} loài · ${totalPetCopies} bản`;
    shop.replaceChildren();
    products.forEach(([id, icon, name, cost, kind]) => {
      const pet = id.replace(/^pet-/, "");
      const owned = (current.owned || ["default"]).includes(id.replace(/^avatar-/, "").replace(/^pet-/, ""));
      const copies = kind === "pet" ? petCopies(current, pet) : 0;
      const config = kind === "pet" ? FARM_CATALOG.pets.find((item) => item.id === pet) : null;
      const card = node("article", undefined, "sf-shop-item");
      const detail = kind === "pet"
        ? owned ? `${copies} bản · ${config?.rarity || "pet đồng hành"}` : `${cost} 💎 · Pet đồng hành`
        : `${cost} 💎 · Avatar`;
      card.append(node("span", icon, "sf-shop-icon"), node("strong", name), node("small", detail));
      const button = node("button", owned ? "Đã mở khóa" : "Đổi kim cương", "nut-phu");
      button.type = "button";
      button.disabled = owned || (Number(current.gems) || 0) < cost;
      button.addEventListener("click", () => redeemItem(id, kind));
      card.append(button);
      shop.append(card);
    });
  }

  async function redeemItem(itemId, kind) {
    if (!window.confirm("Xác nhận dùng kim cương để mở khóa vật phẩm này?")) return;
    try {
      if (user) {
        try {
          const result = await api("shop-redeem", { itemId });
          profile.gems = result.profile.gems;
          profile.owned = result.profile.owned;
        } catch (error) {
          if (!error.message.includes("chưa được cấu hình") && !error.message.includes("Không kết nối được")) throw error;
          redeemLocally(itemId);
        }
      } else {
        redeemLocally(itemId);
      }
      renderShop();
      renderStats();
      showPurchaseCelebration(kind === "pet" ? "Pet đồng hành mới đã mở khóa" : "Avatar mới đã mở khóa", kind === "pet" ? "🐾" : "✨", document.activeElement, "Đã mua thành công!");
      document.getElementById("sf-avatar").classList.add("sf-unlock");
      window.setTimeout(() => document.getElementById("sf-avatar")?.classList.remove("sf-unlock"), 900);
      const state = app?.getState?.();
      if (state && profile) {
        state.gems = Number(profile.gems) || 0;
        app.saveState(state);
      }
      showNotice(kind === "pet" ? "Pet đồng hành mới đã mở khóa! Hãy chọn pet trong hồ sơ." : "Avatar mới đã mở khóa! Hãy chọn avatar trong hồ sơ.");
    } catch (error) {
      console.error("Không đổi được vật phẩm:", error);
      showNotice(error.message, true);
    }

    function redeemLocally(itemId) {
      const costs = { "avatar-sunrise": 35, "avatar-comet": 55, "avatar-lotus": 75, "avatar-phoenix": 140, "pet-owl": 600, "pet-fox": 950, "pet-moon-cat": 1500 };
      const local = profile || localProfile();
      const value = itemId.replace(/^avatar-/, "").replace(/^pet-/, "");
      if ((local.owned || []).includes(value)) throw new Error("Bạn đã sở hữu vật phẩm này.");
      if (Number(local.gems) < costs[itemId]) throw new Error("Chưa đủ kim cương.");
      local.gems -= costs[itemId];
      local.owned = [...new Set([...(local.owned || []), value])];
      if (kind === "pet") local.petCopies = { ...(local.petCopies || {}), [value]: 1 };
      profile = local;
      writeLocal(LOCAL_PROFILE_KEY, local);
    }
  }

  function defaultFarm() {
    return {
      plots: Array(6).fill(null), animals: [],
      seeds: { carrot: 3 }, eggs: {}, incubatingEgg: null, pets: [], gardenPetIds: [], equippedPets: [], petCooldowns: {}, produce: {},
      petFood: 0,
      shopPurchases: { bucket: -1, seeds: {}, eggs: {} },
      weather: "sunny", weatherAt: Date.now(), version: 3, starterAnimalGranted: false
    };
  }

  function normalizeGardenPetIds(state) {
    state.pets = Array.isArray(state.pets) ? state.pets : [];
    const petIds = new Set(state.pets.filter(Boolean).map((pet) => pet.instanceId));
    state.gardenPetIds = Array.isArray(state.gardenPetIds)
      ? [...new Set(state.gardenPetIds.filter((id) => typeof id === "string" && petIds.has(id)))].slice(0, 10)
      : state.pets.slice(0, 10).map((pet) => pet.instanceId);
    return state.gardenPetIds;
  }

  async function loadFarm() {
    if (!document.getElementById("sf-plots") || farmActionsInFlight.size) return;
    const sequence = ++farmRequestSequence;
    try {
      if (user) {
        const result = await api("farm-read");
        if (sequence !== farmRequestSequence) return;
        farm = result.farm;
        farmShop = result.shop;
        farmReadOnlyFallback = Boolean(result.readOnlyFallback);
        accountReadOnlyFallback = profileReadOnlyFallback || farmReadOnlyFallback;
        if (farmReadOnlyFallback) {
          showNotice(`Đang xem nông trại dự phòng từ ${result.source === "pocketbase" ? "PocketBase" : "Supabase"} ở chế độ chỉ đọc. Các giao dịch sẽ mở lại khi Firestore hoạt động.`, true);
        }
      } else {
        farm = advanceLocalFarm(readLocal(LOCAL_FARM_KEY, defaultFarm()));
        farmShop = null;
      }
      renderFarm();
    } catch (error) {
      if (sequence !== farmRequestSequence) return;
      console.error("Không tải được nông trại:", error);
      farm = advanceLocalFarm(readLocal(LOCAL_FARM_KEY, defaultFarm()));
      farmShop = null;
      renderFarm();
      showNotice(`Nông trại đang dùng bản lưu trên thiết bị này. Chưa đồng bộ được máy chủ: ${error.message}`);
    }
  }

  function scheduleFarmWeatherRefresh() {
    if (farmWeatherTimer !== null) window.clearTimeout(farmWeatherTimer);
    if (!farm) return;
    const changeAt = Number(farm.weatherAt) + FARM_WEATHER_INTERVAL_MS;
    const delay = Math.max(1000, changeAt - Date.now() + 100);
    farmWeatherTimer = window.setTimeout(() => {
      farmWeatherTimer = null;
      if (document.body.classList.contains("sf-farm-screen-active")) void loadFarm();
    }, delay);
  }

  async function farmAction(operation, extra = {}) {
    const actionKey = farmActionKey(operation, extra);
    if (farmActionsInFlight.has(actionKey)) return;
    farmActionsInFlight.add(actionKey);
    farmRequestSequence += 1;
    const generation = userGeneration;
    const previousGems = Number((profile || localProfile()).gems) || 0;
    const readyCropCount = operation === "harvest-all"
      ? FARM_CATALOG.harvestReadyCrops(farm?.plots || [], farm?.produce || {}, Date.now()).harvestedCount
      : 0;
    let harvestedCount = readyCropCount;
    let earnedGems = null;
    let refreshFarmAfterConflict = false;
    const pendingButton = setFarmActionPending(operation, extra);
    animateFarmAction(operation, extra.slot);
    try {
      if (user) {
        try {
          const result = await api("farm-action", { operation, ...extra });
          if (generation !== userGeneration) return;
          farm = result.farm;
          farmShop = result.shop;
          if (Number.isFinite(Number(result.harvestedCount))) harvestedCount = Number(result.harvestedCount);
          if (Number.isFinite(Number(result.earnedGems))) earnedGems = Number(result.earnedGems);
          if (Number.isFinite(Number(result.gems))) {
            profile = { ...(profile || localProfile()), gems: Math.max(0, Number(result.gems)) };
          }
        } catch (error) {
          if (generation !== userGeneration) return;
          if (["feed-pet", "feed-all-pets", "buy-pet-food"].includes(operation)) throw error;
          if (!isBackendUnavailable(error) && ![401, 403].includes(error.status)) throw error;
          farm = localFarmAction(operation, extra);
          farmShop = null;
          showNotice("Nông trại đang chạy bằng bản lưu trên thiết bị này; thay đổi chưa đồng bộ lên máy chủ.");
        }
      } else {
        farm = localFarmAction(operation, extra);
        farmShop = null;
      }
      if (generation !== userGeneration) return;
      renderFarm();
      if (["buy-seed", "buy-egg", "buy-animal"].includes(operation)) {
        let purchaseName = "Vật phẩm nông trại";
        let purchaseIcon = "🌿";
        if (operation === "buy-seed") {
          const seed = FARM_CATALOG.seeds.find((item) => item.id === extra.seedId);
          purchaseName = seed?.name || "Hạt giống mới";
          purchaseIcon = seed?.icon || "🌱";
        } else if (operation === "buy-egg") {
          const egg = FARM_CATALOG.eggs.find((item) => item.id === extra.eggId);
          purchaseName = egg?.name || "Trứng pet mới";
          purchaseIcon = egg?.icon || "🥚";
        } else if (operation === "buy-animal") {
          purchaseName = ANIMALS[extra.animalId]?.name ? `${ANIMALS[extra.animalId].name} mới` : "Vật nuôi mới";
          purchaseIcon = ANIMALS[extra.animalId]?.icon || "🐾";
        }
        showPurchaseCelebration(purchaseName, purchaseIcon, document.activeElement);
        renderShop();
      }
      if (["sell-farm-pet", "sell-produce", "sell-crop"].includes(operation)) {
        const gained = earnedGems ?? Math.max(0, (Number(profile?.gems) || 0) - previousGems);
        let saleName = "Vật phẩm nông trại";
        let saleIcon = "💰";
        if (operation === "sell-farm-pet") {
          const pet = (farm?.pets || []).find((item) => item.instanceId === extra.instanceId);
          saleName = pet ? FARM_CATALOG.pets.find((item) => item.id === pet.kind)?.name || "Pet" : "Pet";
          saleIcon = "🐾";
        } else if (operation === "sell-produce") {
          const produce = getFarmProduceCatalog().get(extra.seedId);
          saleName = produce?.name || "Nông sản";
          saleIcon = produce?.icon || "🌾";
        } else if (operation === "sell-crop") {
          const seedId = farm?.plots?.[extra.slot]?.seedId;
          saleName = FARM_CATALOG.seeds.find((item) => item.id === seedId)?.name || "Cây trồng";
          saleIcon = "🌿";
        }
        showPurchaseCelebration(`${saleName} · +${gained} 💎`, saleIcon, pendingButton, "Đã bán thành công!");
        showNotice(gained ? `Đã bán thành công, bạn nhận được ${gained} 💎.` : "Đã bán thành công. Ví kim cương đã đạt giới hạn tối đa.");
        renderProfile();
        renderShop();
      }
      if (operation === "harvest-all") {
        showNotice(`Đã thu hoạch ${harvestedCount} cây đủ điều kiện. Đã dùng ${FARM_CATALOG.bulkHarvestCost} 💎.`);
        renderProfile();
      }
      if (operation === "buy-pet-food") {
        showPurchaseCelebration(`${FARM_CATALOG.petFeedPurchaseAmount} phần thức ăn`, "🍎", pendingButton);
        showNotice(`Đã mua ${FARM_CATALOG.petFeedPurchaseAmount} phần thức ăn cho pet.`);
        renderProfile();
      }
      if (operation === "feed-pet" || operation === "feed-all-pets") {
        showNotice(operation === "feed-pet" ? "Pet đã được cho ăn và hồi sức." : "Cả đàn pet đã được cho ăn.");
      }
      if (operation === "collect-hatched-egg") {
        showNotice("Trứng đã nở! Pet mới đã được thêm vào ba lô.");
      }
      animateFarmAction(operation, extra.slot);
    } catch (error) {
      if (generation !== userGeneration) return;
      console.error("Thao tác nông trại không thành công:", error);
      showNotice(error.message, true);
      document.getElementById("sf-farm-scene")?.classList.add("sf-shake");
      window.setTimeout(() => document.getElementById("sf-farm-scene")?.classList.remove("sf-shake"), 450);
      refreshFarmAfterConflict = operation === "harvest-all" && error.status === 409;
    } finally {
      farmActionsInFlight.delete(actionKey);
      const currentButton = getFarmActionButton(operation, extra);
      for (const button of new Set([pendingButton, currentButton])) {
        if (!button?.isConnected) continue;
        button.disabled = false;
        button.removeAttribute("aria-busy");
        button.textContent = button.dataset.idleLabel || button.textContent;
      }
      updateCropProgress();
      if (refreshFarmAfterConflict && generation === userGeneration) void loadFarm();
    }
  }

  function farmActionKey(operation, extra = {}) {
    if (operation === "harvest-all") return operation;
    if (operation === "feed-all-pets" || operation === "buy-pet-food") return operation;
    if (operation === "swap-garden-pet") return `${operation}:${extra.incomingInstanceId || "farm"}`;
    if (operation === "place-pet" || operation === "store-pet") return `${operation}:${extra.instanceId || "farm"}`;
    if (operation === "feed-pet") return `${operation}:${extra.instanceId || "farm"}`;
    return `${operation}:${Number.isInteger(Number(extra.slot)) ? extra.slot : extra.seedId || extra.eggId || extra.animalId || "farm"}`;
  }

  function getFarmActionButton(operation, extra) {
    if (operation === "swap-garden-pet") {
      return [...document.querySelectorAll('[data-farm-operation="swap-garden-pet"]')]
        .find((button) => button.dataset.incomingInstanceId === extra.incomingInstanceId) || null;
    }
    if (["feed-pet", "feed-all-pets", "buy-pet-food"].includes(operation)) {
      return [...document.querySelectorAll(`[data-farm-operation="${operation}"]`)]
        .find((button) => operation !== "feed-pet"
          || button.closest(".sf-pasture-pet-chip")?.dataset.instanceId === extra.instanceId) || null;
    }
    if (!["plant", "water", "harvest", "harvest-all"].includes(operation)) return null;
    return operation === "harvest-all"
      ? document.querySelector(`[data-farm-operation="${operation}"]`)
      : document.querySelector(`[data-farm-operation="${operation}"][data-farm-slot="${Number(extra.slot)}"]`);
  }

  function markFarmActionButtonPending(button, operation) {
    if (!button) return;
    if (!button.dataset.idleLabel) button.dataset.idleLabel = button.textContent;
    button.disabled = true;
    button.setAttribute("aria-busy", "true");
    button.textContent = operation === "plant"
      ? "Đang gieo…"
      : operation === "water"
        ? "Đang tưới…"
        : operation === "swap-garden-pet"
          ? "Đang đổi pet…"
          : operation === "feed-pet" || operation === "feed-all-pets"
            ? "Đang cho ăn…"
            : operation === "buy-pet-food"
              ? "Đang mua…"
              : "Đang thu hoạch…";
  }

  function setFarmActionPending(operation, extra) {
    const button = getFarmActionButton(operation, extra);
    markFarmActionButtonPending(button, operation);
    return button;
  }

  function advanceLocalFarm(state) {
    const now = Date.now();
    normalizeGardenPetIds(state);
    let changed = refreshFarmWeather(state, now);
    changed = FARM_CATALOG.applyFarmWeather(state, now) || changed;
    changed = FARM_CATALOG.advancePetHunger(state, now) || changed;
    state.petFood = Math.max(0, Math.min(999, Math.floor(Number(state.petFood) || 0)));
    if (!state.starterAnimalGranted) {
      if (!state.animals.length) {
        state.animals.push({
          id: `${now}-starter-chicken`,
          kind: "chicken",
          bornAt: now,
          lastCollectedAt: 0,
          lastBreedAt: now,
          happiness: 1
        });
      }
      state.starterAnimalGranted = true;
      changed = true;
    }
    state.plots.forEach((crop, index) => {
      if (!crop) return;
      const seedId = crop.seedId || (crop.kind === "rare" ? "dragon-fruit" : "carrot");
      const seedCount = Number(state.seeds[seedId]) || 0;
      if (seedCount >= 99
        || now - Number(crop.plantedAt) < 24 * 60 * 60 * 1000
        || now - Number(crop.lastSeedAt || crop.plantedAt) < 7 * 24 * 60 * 60 * 1000) return;
      state.seeds[seedId] = seedCount + 1;
      state.plots[index] = { ...crop, seedId, lastSeedAt: now };
      changed = true;
    });
    const breeding = FARM_CATALOG.breedAnimals(
      state.animals,
      now,
      10,
      () => `${now}-${Math.random()}`
    );
    if (breeding.bredKind) {
      state.animals = breeding.animals;
      changed = true;
    }
    if (changed) writeLocal(LOCAL_FARM_KEY, state);
    return state;
  }

  function localFarmAction(operation, extra) {
    const state = farm || defaultFarm();
    state.seeds = { carrot: 3, ...(state.seeds || {}) };
    state.eggs = { ...(state.eggs || {}) };
    state.shopPurchases = state.shopPurchases || { bucket: -1, seeds: {}, eggs: {} };
    state.incubatingEgg = state.incubatingEgg || null;
    state.pets = Array.isArray(state.pets) ? state.pets : [];
    state.petFood = Math.max(0, Math.min(999, Math.floor(Number(state.petFood) || 0)));
    state.petCooldowns = state.petCooldowns && typeof state.petCooldowns === "object" ? state.petCooldowns : {};
    normalizeGardenPetIds(state);
    FARM_CATALOG.advancePetHunger(state, Date.now());
    state.equippedPets = Array.isArray(state.equippedPets) ? state.equippedPets : [];
    const now = Date.now();
    refreshFarmWeather(state, now);
    FARM_CATALOG.applyFarmWeather(state, now);
    if (operation === "buy-seed") {
      const seed = FARM_CATALOG.seeds.find((item) => item.id === extra.seedId);
      if (!seed) throw new Error("Hạt giống không hợp lệ.");
      const shop = FARM_CATALOG.getFarmShopRotation(user?.uid || "local-device", now, state.shopPurchases);
      if (!shop.seeds.some((offer) => offer.id === seed.id)) throw new Error("Hạt giống này không có trong đợt bán hiện tại.");
      const shopPurchases = FARM_CATALOG.recordFarmShopPurchase(state.shopPurchases, shop, "seeds", seed.id);
      if (!shopPurchases) throw new Error("Hạt giống này đã hết hàng trong đợt hiện tại.");
      if ((Number(state.seeds[seed.id]) || 0) >= 99) throw new Error("Túi hạt giống này đã đầy.");
      const localProfileData = profile || localProfile();
      if ((Number(localProfileData.gems) || 0) < seed.price) throw new Error(`Cần ${seed.price} 💎 để mua hạt ${seed.name}.`);
      localProfileData.gems -= seed.price;
      profile = localProfileData;
      writeLocal(LOCAL_PROFILE_KEY, localProfileData);
      state.seeds[seed.id] = (Number(state.seeds[seed.id]) || 0) + 1;
      state.shopPurchases = shopPurchases;
    } else if (operation === "buy-egg") {
      const egg = FARM_CATALOG.eggs.find((item) => item.id === extra.eggId);
      if (!egg) throw new Error("Trứng pet không hợp lệ.");
      if (egg.leaderboardOnly || !Number.isFinite(egg.price)) throw new Error("Trứng Siêu Cấp chỉ dành cho Top 1 bảng xếp hạng tuần.");
      const shop = FARM_CATALOG.getFarmShopRotation(user?.uid || "local-device", now, state.shopPurchases);
      if (!shop.eggs.some((offer) => offer.id === egg.id)) throw new Error("Trứng này không có trong đợt bán hiện tại.");
      const shopPurchases = FARM_CATALOG.recordFarmShopPurchase(state.shopPurchases, shop, "eggs", egg.id);
      if (!shopPurchases) throw new Error("Trứng này đã hết hàng trong đợt hiện tại.");
      if ((Number(state.eggs[egg.id]) || 0) >= 20) throw new Error("Kho trứng đã đầy.");
      const localProfileData = profile || localProfile();
      if ((Number(localProfileData.gems) || 0) < egg.price) throw new Error(`Cần ${egg.price} 💎 để mua trứng ${egg.name}.`);
      localProfileData.gems -= egg.price;
      profile = localProfileData;
      writeLocal(LOCAL_PROFILE_KEY, localProfileData);
      state.eggs[egg.id] = (Number(state.eggs[egg.id]) || 0) + 1;
      state.shopPurchases = shopPurchases;
    } else if (operation === "hatch-egg") {
      const eggIds = Array.isArray(extra.eggs) ? extra.eggs : Array(3).fill(extra.eggId);
      if (eggIds.length < 1 || eggIds.length > 3) throw new Error("Mỗi mẻ cần chọn từ 1 đến 3 quả trứng.");
      const selectedEggs = eggIds.map((eggId) => FARM_CATALOG.eggs.find((item) => item.id === eggId));
      if (selectedEggs.some((egg) => !egg)) throw new Error("Có loại trứng không hợp lệ trong mẻ ấp.");
      if (state.incubatingEgg) throw new Error("Ổ ấp đang có một quả trứng. Hãy đợi trứng nở trước nhé.");
      const selectedCounts = new Map();
      eggIds.forEach((eggId) => selectedCounts.set(eggId, (selectedCounts.get(eggId) || 0) + 1));
      for (const [eggId, count] of selectedCounts) {
        if ((Number(state.eggs[eggId]) || 0) < count) throw new Error("Kho không đủ số trứng bạn đã chọn.");
      }
      const pets = selectedEggs.map((egg) => {
        const petId = egg.petIds[Math.floor(Math.random() * egg.petIds.length)];
        return { instanceId: crypto.randomUUID(), eggId: egg.id, petId };
      });
      if (pets.some((pet) => !FARM_CATALOG.pets.some((item) => item.id === pet.petId))) throw new Error("Không thể ấp trứng lúc này.");
      selectedCounts.forEach((count, eggId) => { state.eggs[eggId] -= count; });
      const petEffects = FARM_CATALOG.activateGardenPetEffects(state, "hatch", now);
      const hatchDuration = Math.max(...selectedEggs.map((egg) => egg.hatchMs));
      const adjustedHatchDuration = FARM_CATALOG.getHatchDurationMs(hatchDuration, petEffects);
      state.incubatingEgg = {
        instanceId: crypto.randomUUID(),
        eggId: eggIds[0],
        eggIds,
        pets,
        startedAt: now,
        hatchAt: now + adjustedHatchDuration,
        hatchDurationMs: adjustedHatchDuration
      };
      showNotice(`🥚 Đã đặt ${eggIds.length} trứng (${getIncubatingEggSummary(eggIds)}) vào ổ ấp. Mẻ nở khi trứng lâu nhất hoàn tất!`);
    } else if (operation === "collect-hatched-egg") {
      const incubating = state.incubatingEgg;
      if (!incubating) throw new Error("Ổ ấp hiện chưa có trứng.");
      if (now < Number(incubating.hatchAt)) throw new Error("Trứng vẫn đang nở, hãy chờ thêm nhé.");
      const pets = incubating.pets || (incubating.petId
        ? [{ instanceId: incubating.instanceId, petId: incubating.petId }]
        : []);
      if (pets.some((item) => !FARM_CATALOG.pets.some((pet) => pet.id === item.petId))) throw new Error("Không tìm thấy pet vừa nở. Trứng vẫn được giữ lại để thử lần nữa.");
      if (state.pets.length + pets.length > 100) throw new Error(`Bộ sưu tập không còn đủ chỗ nhận ${pets.length} pet. Hãy gỡ bớt pet rồi nhận trứng nhé.`);
      state.pets.push(...pets.map((item) => ({ instanceId: `${item.instanceId}-pet`, kind: item.petId, age: 1, happiness: 100 })));
      state.incubatingEgg = null;
    } else if (operation === "plant") {
      const slot = Number(extra.slot);
      const seedId = extra.seedId || (extra.kind === "rare" ? "dragon-fruit" : "carrot");
      const seed = FARM_CATALOG.seeds.find((item) => item.id === seedId);
      if (!seed || !Number.isInteger(slot) || slot < 0 || slot >= 6 || state.plots[slot]) throw new Error("Ô đất hoặc hạt giống chưa sẵn sàng.");
      if ((Number(state.seeds[seedId]) || 0) <= 0) throw new Error("Bạn chưa có hạt giống phù hợp.");
      state.seeds[seedId] -= 1;
      const petEffects = FARM_CATALOG.combineFarmEffects(
        FARM_CATALOG.activateGardenPetEffects(state, "plant", now),
        FARM_CATALOG.getFarmWeatherEffects(state.weather)
      );
      state.plots[slot] = {
        seedId,
        kind: seed.rarity === "common" ? "common" : "rare",
        plantedAt: now,
        wateredAt: FARM_CATALOG.getFarmWeatherConfig(state.weather).autoWater ? now : 0,
        lastSeedAt: now,
        harvestCount: 0,
        growMs: FARM_CATALOG.getCropGrowMs(seed.growMs, petEffects)
      };
    } else if (operation === "water") {
      const slot = Number(extra.slot);
      if (!Number.isInteger(slot) || slot < 0 || slot >= 6) throw new Error("Ô đất này không hợp lệ.");
      const crop = state.plots[slot];
      if (!crop) throw new Error("Không có cây ở ô đất này.");
      if (FARM_CATALOG.isCropExhausted(crop, FARM_CATALOG.seeds.find((item) => item.id === crop.seedId))) {
        throw new Error("Cây đã thu hoạch hết trái; cây vẫn được giữ lại trong ô đất.");
      }
      crop.wateredAt = now;
    } else if (operation === "harvest") {
      const slot = Number(extra.slot);
      if (!Number.isInteger(slot) || slot < 0 || slot >= 6) throw new Error("Ô đất này không hợp lệ.");
      const crop = state.plots[slot];
      const seed = FARM_CATALOG.seeds.find((item) => item.id === crop?.seedId);
      const growTime = Number(crop?.growMs) || seed?.growMs || (crop?.kind === "rare" ? 4 * 60 * 60 * 1000 : 60 * 60 * 1000);
      if (!crop || now - crop.plantedAt < growTime) throw new Error("Cây vẫn đang lớn.");
      if (FARM_CATALOG.isCropExhausted(crop, seed)) throw new Error("Cây đã thu hoạch hết trái; cây vẫn được giữ lại trong ô đất.");
      if (!crop.wateredAt) throw new Error("Cây cần được tưới trước khi thu hoạch.");
      const produce = seed?.id || (crop.kind === "rare" ? "dragon-fruit" : "carrot");
      if ((Number(state.produce[produce]) || 0) >= 999) throw new Error("Kho nông sản này đã đầy, hãy bán bớt trước khi thu hoạch.");
      const petEffects = FARM_CATALOG.combineFarmEffects(
        FARM_CATALOG.activateGardenPetEffects(state, "harvest", now),
        FARM_CATALOG.getFarmWeatherEffects(state.weather)
      );
      state.produce[produce] = Math.min(999, (Number(state.produce[produce]) || 0) + 1);
      const rewards = FARM_CATALOG.applyHarvestPassives(state, produce, petEffects);
      if (rewards.bonusGem) {
        const localProfileData = profile || localProfile();
        localProfileData.gems = Math.min(1_000_000_000, (Number(localProfileData.gems) || 0) + 1);
        profile = localProfileData;
        writeLocal(LOCAL_PROFILE_KEY, localProfileData);
      }
      state.plots[slot] = FARM_CATALOG.nextCropAfterHarvest(
        crop,
        seed,
        now,
        FARM_CATALOG.getCropGrowMs(seed.regrowMs, petEffects)
      );
    } else if (operation === "harvest-all") {
      const petEffects = FARM_CATALOG.combineFarmEffects(
        FARM_CATALOG.getGardenPetEffects(state, "harvest", now),
        FARM_CATALOG.getFarmWeatherEffects(state.weather)
      );
      const result = FARM_CATALOG.harvestReadyCrops(state.plots, state.produce, now, {
        effects: petEffects,
        seeds: state.seeds,
        pets: state.pets,
        gardenPetIds: state.gardenPetIds
      });
      if (!result.harvestedCount) throw new Error("Chưa có cây nào đủ điều kiện thu hoạch tất cả.");
      const localProfileData = profile || localProfile();
      if ((Number(localProfileData.gems) || 0) < FARM_CATALOG.bulkHarvestCost) {
        throw new Error(`Cần ${FARM_CATALOG.bulkHarvestCost} 💎 để thu hoạch tất cả.`);
      }
      FARM_CATALOG.activateGardenPetEffects(state, "harvest", now);
      localProfileData.gems = Math.min(
        1_000_000_000,
        (Number(localProfileData.gems) || 0) - FARM_CATALOG.bulkHarvestCost + result.bonusGems
      );
      profile = localProfileData;
      writeLocal(LOCAL_PROFILE_KEY, localProfileData);
      state.plots = result.plots;
      state.produce = result.produce;
      state.seeds = result.seeds;
      state.pets = result.pets;
    } else if (operation === "remove-crop") {
      const slot = Number(extra.slot);
      const crop = Number.isInteger(slot) && slot >= 0 && slot < 6 ? state.plots[slot] : null;
      if (!crop) throw new Error("Không có cây ở ô đất này để nhổ.");
      state.plots[slot] = null;
    } else if (operation === "place-pet") {
      const instanceId = String(extra.instanceId || "");
      if (!state.pets.some((item) => item.instanceId === instanceId)) throw new Error("Không tìm thấy pet này trong ba lô.");
      if (state.gardenPetIds.includes(instanceId)) throw new Error("Pet này đang ở trong vườn.");
      if (state.gardenPetIds.length >= 10) throw new Error("Vườn đã đủ 10 pet. Hãy cất một bạn vào ba lô trước nhé.");
      state.gardenPetIds.push(instanceId);
    } else if (operation === "store-pet") {
      const instanceId = String(extra.instanceId || "");
      if (!state.gardenPetIds.includes(instanceId)) throw new Error("Pet này không ở trong vườn.");
      state.gardenPetIds = state.gardenPetIds.filter((id) => id !== instanceId);
    } else if (operation === "feed-pet") {
      const feeding = FARM_CATALOG.feedGardenPets(state, [extra.instanceId], now);
      if (feeding.error === "not-garden") throw new Error("Chỉ có thể cho pet đang ở trong vườn ăn.");
      if (feeding.error === "already-full") throw new Error("Pet này đã no rồi.");
      if (feeding.error === "not-enough-food") throw new Error("Bạn chưa có thức ăn. Học bài để nhận hoặc mua thêm nhé.");
    } else if (operation === "feed-all-pets") {
      const feeding = FARM_CATALOG.feedGardenPets(state, state.gardenPetIds, now);
      if (feeding.error === "already-full" || feeding.error === "empty") throw new Error("Các pet trong vườn đều đã no.");
      if (feeding.error === "not-enough-food") {
        throw new Error(`Cần ${feeding.required} phần thức ăn; hiện có ${state.petFood}.`);
      }
    } else if (operation === "buy-pet-food") {
      const localProfileData = profile || localProfile();
      const cost = FARM_CATALOG.petFeedGemCost;
      if (state.petFood + FARM_CATALOG.petFeedPurchaseAmount > 999) throw new Error("Kho thức ăn đã gần đầy. Hãy cho pet ăn trước nhé.");
      if ((Number(localProfileData.gems) || 0) < cost) throw new Error(`Cần ${cost} 💎 để mua thức ăn.`);
      localProfileData.gems -= cost;
      state.petFood += FARM_CATALOG.petFeedPurchaseAmount;
      profile = localProfileData;
      writeLocal(LOCAL_PROFILE_KEY, localProfileData);
    } else if (operation === "sell-farm-pet") {
      const pet = state.pets.find((item) => item.instanceId === extra.instanceId);
      if (!pet) throw new Error("Không tìm thấy pet này trong nông trại.");
      if ((state.equippedPets || []).includes(pet.instanceId)) throw new Error("Hãy gỡ pet khỏi đội hình trước khi bán.");
      const config = FARM_CATALOG.pets.find((item) => item.id === pet.kind);
      if (!config || !Number.isSafeInteger(config.sellGems) || config.sellGems <= 0) throw new Error("Pet này chưa có giá bán hợp lệ.");
      const localProfileData = profile || localProfile();
      localProfileData.gems = Math.min(1_000_000_000, (Number(localProfileData.gems) || 0) + config.sellGems);
      profile = localProfileData;
      writeLocal(LOCAL_PROFILE_KEY, localProfileData);
      state.pets = state.pets.filter((item) => item.instanceId !== pet.instanceId);
      state.gardenPetIds = state.gardenPetIds.filter((id) => id !== pet.instanceId);
      state.equippedPets = (state.equippedPets || []).filter((id) => id !== pet.instanceId);
    } else if (operation === "sell-produce") {
      const seed = FARM_CATALOG.seeds.find((item) => item.id === extra.seedId)
        || Object.values(ANIMALS)
          .filter((item) => item.product === extra.seedId)
          .map((item) => ({ ...item, id: item.product }))[0];
      const quantity = Number(state.produce?.[seed?.id]) || 0;
      if (!seed || !Number.isSafeInteger(seed.sellGems) || seed.sellGems <= 0) throw new Error("Nông sản này chưa có giá bán hợp lệ.");
      if (quantity <= 0) throw new Error("Bạn chưa có nông sản này để bán.");
      const localProfileData = profile || localProfile();
      const petEffects = FARM_CATALOG.combineFarmEffects(
        FARM_CATALOG.activateGardenPetEffects(state, "sell", now),
        FARM_CATALOG.getFarmWeatherEffects(state.weather)
      );
      const sale = FARM_CATALOG.getSaleGems(quantity * seed.sellGems, petEffects);
      localProfileData.gems = Math.min(1_000_000_000, (Number(localProfileData.gems) || 0) + sale);
      profile = localProfileData;
      writeLocal(LOCAL_PROFILE_KEY, localProfileData);
      state.produce[seed.id] = 0;
    } else if (operation === "sell-crop") {
      const slot = Number(extra.slot);
      const crop = Number.isInteger(slot) && slot >= 0 && slot < 6 ? state.plots[slot] : null;
      const seed = FARM_CATALOG.seeds.find((item) => item.id === crop?.seedId);
      if (!crop || !seed || !Number.isSafeInteger(seed.sellGems) || seed.sellGems <= 0) throw new Error("Không có cây hợp lệ ở ô đất này để bán.");
      const localProfileData = profile || localProfile();
      const petEffects = FARM_CATALOG.combineFarmEffects(
        FARM_CATALOG.activateGardenPetEffects(state, "sell", now),
        FARM_CATALOG.getFarmWeatherEffects(state.weather)
      );
      const sale = FARM_CATALOG.getSaleGems(seed.sellGems, petEffects);
      localProfileData.gems = Math.min(1_000_000_000, (Number(localProfileData.gems) || 0) + sale);
      profile = localProfileData;
      writeLocal(LOCAL_PROFILE_KEY, localProfileData);
      state.plots[slot] = null;
    } else if (operation === "buy-animal") {
      const costs = { chicken: 12, cow: 35, sheep: 28, bee: 24, rabbit: 20 };
      if (state.animals.length >= 10) throw new Error("Chuồng đã đủ 10 vật nuôi.");
      const localProfileData = profile || localProfile();
      if ((Number(localProfileData.gems) || 0) < costs[extra.kind]) throw new Error("Chưa đủ kim cương.");
      localProfileData.gems -= costs[extra.kind];
      profile = localProfileData;
      writeLocal(LOCAL_PROFILE_KEY, localProfileData);
      state.animals.push({ id: `${now}-${Math.random()}`, kind: extra.kind, bornAt: now, lastCollectedAt: 0, lastBreedAt: now, happiness: 0 });
    } else if (operation === "collect") {
      const animal = state.animals.find((item) => item.id === extra.animalId);
      const config = animal && ANIMALS[animal.kind];
      const last = Number(animal?.lastCollectedAt || animal?.bornAt);
      if (!animal || !config || now - last < config.interval) throw new Error("Nông sản chưa sẵn sàng.");
      const product = { chicken: "egg", cow: "milk", sheep: "wool", bee: "honey", rabbit: "carrot" }[animal.kind];
      state.produce[product] = Math.min(99, (state.produce[product] || 0) + 1);
      animal.lastCollectedAt = now;
    } else if (operation === "care-all") {
      const readyAnimals = state.animals.filter((animal) =>
        now - Number(animal.lastCareAt || 0) >= ANIMAL_CARE_COOLDOWN_MS
      );
      if (!state.animals.length) throw new Error("Bạn chưa có vật nuôi để cho ăn.");
      if (!readyAnimals.length) throw new Error("Đàn vật nuôi đã được cho ăn; hãy quay lại sau nhé.");
      readyAnimals.forEach((animal) => {
        animal.happiness = Math.min(5, (Number(animal.happiness) || 0) + 1);
        animal.lastCareAt = now;
      });
    }
    writeLocal(LOCAL_FARM_KEY, state);
    return state;
  }

  function createRoamingFarmAnimal(icon, label, index, speed, kind) {
    const roamingAnimal = node("span", undefined, "sf-roaming-animal");
    const body = node("span", undefined, "sf-roaming-animal-body");
    body.append(node("span", icon, "sf-roaming-animal-icon"));
    roamingAnimal.append(body);
    roamingAnimal.dataset.kind = kind;
    roamingAnimal.title = label;
    roamingAnimal.setAttribute("aria-label", `${label} đang đi lại trên đồng cỏ`);
    roamingAnimal.style.setProperty("--animal-delay", `${index * -2.7}s`);
    roamingAnimal.style.setProperty("--animal-speed", `${speed}s`);
    const home = (index * 13) % 70;
    const destination = Math.min(86, home + Math.max(12, 86 - home));
    roamingAnimal.style.setProperty("--animal-home", `${home}%`);
    roamingAnimal.style.setProperty("--animal-destination", `${destination}%`);
    roamingAnimal.style.setProperty("--animal-midpoint", `${home + (destination - home) * 0.34}%`);
    roamingAnimal.style.setProperty("--animal-return-point", `${home + (destination - home) * 0.48}%`);
    return roamingAnimal;
  }

  function renderFarmShop() {
    const root = document.getElementById("sf-rotating-shop");
    if (!root || !farm) return;
    const now = Date.now();
    const rotationMs = FARM_CATALOG.SHOP_ROTATION_MS || 5 * 60 * 1000;
    const bucket = Math.floor(now / rotationMs);
    if (!farmShop || farmShop.bucket !== bucket) {
      farmShop = FARM_CATALOG.getFarmShopRotation(user?.uid || "local-device", now, farm.shopPurchases);
    }

    root.replaceChildren();
    const header = node("div", undefined, "sf-rotating-shop-heading");
    const title = node("div", undefined, "sf-rotating-shop-title");
    title.append(
      node("span", "🧺", "sf-rotating-shop-icon"),
      node("div", undefined, "sf-incubator-title")
    );
    title.querySelector(".sf-incubator-title").append(
      node("strong", "Chợ nông trại"),
      node("small", "Quầy hàng riêng của bạn · làm mới sau mỗi 5 phút")
    );
    header.append(title);
    const countdown = node("strong", undefined, "sf-shop-countdown");
    countdown.id = "sf-farm-shop-countdown";
    header.append(countdown);
    root.append(header);
    root.append(node("p", "Hạt và trứng phổ thông luôn có; giống cây và trứng bậc cao xuất hiện ngẫu nhiên. Số lượng mỗi đợt có hạn.", "sf-rotating-shop-note"));

    const offersRoot = node("div", undefined, "sf-rotating-shop-sections");
    [
      { key: "seeds", heading: "🌱 Hạt giống", operation: "buy-seed", idKey: "seedId" },
      { key: "eggs", heading: "🥚 Trứng pet", operation: "buy-egg", idKey: "eggId" }
    ].forEach(({ key, heading, operation, idKey }) => {
      const section = node("section", undefined, "sf-rotating-shop-section");
      section.append(node("h4", heading));
      const grid = node("div", undefined, "sf-rotating-shop-grid");
      (farmShop[key] || []).forEach((offer) => {
        const rarity = FARM_CATALOG.rarities[offer.rarity] || {};
        const card = node("article", undefined, `sf-rotation-card sf-rotation-${offer.rarity}`);
        if (rarity.color) card.style.setProperty("--offer-color", rarity.color);
        const icon = node("span", offer.icon, "sf-rotation-icon");
        card.append(icon, node("strong", offer.name));
        card.append(node("small", `${rarity.label || offer.rarity} · Còn ${offer.remaining}/${offer.stock}`, "sf-rotation-stock"));
        card.append(node("small", key === "seeds"
          ? offer.harvest === "multiple" ? "Thu hoạch nhiều đợt" : "Thu hoạch một vụ"
          : `Nở sau ${formatRemainingTime(offer.hatchMs)}`, "sf-rotation-detail"));
        const button = node("button", `Mua · ${offer.price.toLocaleString("vi-VN")} 💎`, "sf-game-action sf-rotation-buy");
        const gems = Number(profile?.gems ?? localProfile().gems) || 0;
        const owned = key === "seeds"
          ? Number(farm.seeds?.[offer.id]) || 0
          : Number(farm.eggs?.[offer.id]) || 0;
        const inventoryLimit = key === "seeds" ? 99 : 20;
        button.type = "button";
        button.disabled = offer.remaining < 1 || gems < offer.price || owned >= inventoryLimit;
        button.title = offer.remaining < 1
          ? "Đã hết hàng trong đợt này."
          : gems < offer.price
            ? `Cần ${offer.price.toLocaleString("vi-VN")} 💎.`
            : owned >= inventoryLimit
              ? "Kho đã đầy."
              : "";
        button.addEventListener("click", () => farmAction(operation, { [idKey]: offer.id }));
        card.append(button);
        grid.append(card);
      });
      section.append(grid);
      offersRoot.append(section);
    });
    root.append(offersRoot);
    updateFarmShopClock();
  }

  function updateFarmShopClock() {
    const countdown = document.getElementById("sf-farm-shop-countdown");
    if (!countdown || !farmShop) return;
    const remaining = Math.max(0, farmShop.refreshAt - Date.now());
    const seconds = Math.ceil(remaining / 1000);
    countdown.textContent = `Đổi hàng sau ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
    if (remaining === 0) renderFarmShop();
  }

  function renderFarmSeedPicker(availableSeeds) {
    if (!availableSeeds.some((seed) => seed.id === selectedFarmSeedId)) {
      selectedFarmSeedId = availableSeeds[0]?.id || "";
    }
    const selectedSeed = availableSeeds.find((seed) => seed.id === selectedFarmSeedId);
    const selector = document.getElementById("sf-seed-kind");
    if (selector) {
      selector.replaceChildren(...availableSeeds.map((seed) => {
        const option = node("option", `${seed.name} · ×${farm.seeds[seed.id]}`);
        option.value = seed.id;
        return option;
      }));
      selector.disabled = availableSeeds.length === 0;
      if (selectedSeed) selector.value = selectedSeed.id;
    }
    const iconRoot = document.getElementById("sf-selected-seed-icon");
    if (iconRoot) {
      iconRoot.replaceChildren();
      if (selectedSeed) iconRoot.append(createSeedIllustration(selectedSeed).firstElementChild);
    }
    return selectedSeed;
  }

  function renderFarmBackpack() {
    const root = document.getElementById("sf-farm-backpack");
    if (!root || !farm) return;
    const content = document.getElementById("sf-backpack-content");
    if (!content) return;
    const gardenPetIds = normalizeGardenPetIds(farm);
    const seeds = FARM_CATALOG.seeds || [];
    const produceCatalog = getFarmProduceCatalog();
    const produceTotal = [...produceCatalog.keys()].reduce(
      (sum, id) => sum + Math.max(0, Number(farm.produce?.[id]) || 0),
      0
    );
    renderFarmSeedPicker(seeds.filter((seed) => (Number(farm.seeds?.[seed.id]) || 0) > 0));
    const seedTotal = seeds.reduce((sum, seed) => sum + Math.max(0, Number(farm.seeds?.[seed.id]) || 0), 0);
    document.getElementById("sf-backpack-summary").textContent =
      `${(farm.pets || []).length - gardenPetIds.length} pet đang cất · ${seedTotal} hạt · ${produceTotal} nông sản`;
    const toggleCount = document.getElementById("sf-backpack-count");
    if (toggleCount) toggleCount.textContent = String((farm.pets || []).length + seedTotal + produceTotal);
    content.replaceChildren();

    const petsSection = node("section", undefined, "sf-backpack-section");
    const petsHeading = node("div", undefined, "sf-backpack-section-heading");
    const activePetEffects = FARM_CATALOG.getGardenPetEffects(farm);
    const toPercent = (value) => `${Number((value * 100).toFixed(1))}%`;
    const activePassives = [
      [activePetEffects.growthReduction, (value) => `🌱 Giảm thời gian cây lớn ${toPercent(value)}`],
      [activePetEffects.saleBonus, (value) => `💰 Bán nông sản +${toPercent(value)}`],
      [activePetEffects.extraHarvestChance, (value) => `🌾 Cơ hội thêm nông sản ${toPercent(value)}`],
      [activePetEffects.seedReturnChance, (value) => `🌰 Cơ hội hoàn hạt ${toPercent(value)}`],
      [activePetEffects.hatchReduction, (value) => `🥚 Ấp trứng nhanh hơn ${toPercent(value)}`],
      [activePetEffects.experienceBonus, (value) => `✨ Pet nhận thêm ${toPercent(value)} XP`],
      [activePetEffects.bonusGemChance, (value) => `💎 Cơ hội thêm 1 kim cương ${toPercent(value)}`]
    ].filter(([value]) => value > 0).map(([value, format]) => format(value));
    petsHeading.append(
      node("h4", "🐾 Thú cưng"),
      node("small", `${gardenPetIds.length}/10 pet trong vườn · ${(farm.pets || []).length} sở hữu`)
    );
    petsSection.append(
      petsHeading,
      node(
        "p",
        activePassives.length
          ? `Các hiệu ứng của pet trong vườn · ${activePassives.join(" · ")}`
          : "Thả pet vào vườn để kích hoạt nội tại.",
        "sf-backpack-passive-summary"
      )
    );
    const petGrid = node("div", undefined, "sf-backpack-grid sf-backpack-pets");
    (farm.pets || []).forEach((instance) => {
      const pet = FARM_CATALOG.pets.find((item) => item.id === instance.kind);
      if (!pet) return;
      const inGarden = gardenPetIds.includes(instance.instanceId);
      const rarity = FARM_CATALOG.rarities?.[pet.rarity] || {};
      const card = node("article", undefined, `sf-backpack-card sf-backpack-pet${inGarden ? " is-in-garden" : ""}`);
      if (rarity.color) card.style.setProperty("--backpack-accent", rarity.color);
      const progress = FARM_CATALOG.getPetLevelProgress(instance.experience);
      const progressRatio = progress.experienceToNextLevel
        ? progress.experience / progress.experienceToNextLevel
        : 1;
      const progressTrack = node("span", undefined, "sf-pet-xp-track");
      progressTrack.setAttribute("role", "progressbar");
      progressTrack.setAttribute("aria-label", `${pet.name}: kinh nghiệm cấp ${progress.level}`);
      progressTrack.setAttribute("aria-valuemin", "0");
      progressTrack.setAttribute("aria-valuemax", String(progress.experienceToNextLevel || 1));
      progressTrack.setAttribute("aria-valuenow", String(progress.experienceToNextLevel ? progress.experience : 1));
      const progressFill = node("i");
      progressFill.style.width = `${Math.round(progressRatio * 100)}%`;
      progressTrack.append(progressFill);
      card.append(
        node("span", pet.icon, "sf-backpack-item-icon"),
        node("strong", pet.name),
        node("small", `${rarity.label || pet.rarity} · ${inGarden ? "Đang ở vườn" : "Đang trong ba lô"}`),
        node("small", progress.experienceToNextLevel
          ? `Cấp ${progress.level} · ${progress.experience}/${progress.experienceToNextLevel} XP đến cấp ${progress.level + 1} · no ${instance.hunger}%`
          : `Cấp tối đa ${progress.level} · ${progress.totalExperience} XP · no ${instance.hunger}%`),
        progressTrack,
        node("small", "Lên cấp giúp nội tại mạnh dần và hồi chiêu nhanh hơn."),
        node("small", `Nội tại tham khảo: ${pet.ability}`),
        node("small", `Tác dụng StudyMap: ${FARM_CATALOG.getPetPassiveDescription(pet)}`),
        node(
          "small",
          inGarden
            ? Number(farm.petCooldowns?.[instance.instanceId]) > Date.now()
              ? `Đang hồi chiêu · ${formatRemainingTime(Number(farm.petCooldowns[instance.instanceId]) - Date.now())}`
              : !FARM_CATALOG.isPetPassiveWeatherActive(pet, farm.weather)
                ? `Chờ thời tiết ${FARM_CATALOG.getPetPassiveWeatherLabel(pet)}`
              : `Sẵn sàng ${FARM_CATALOG.getPetPassiveTriggerLabel(pet)}`
            : "Thả vào vườn để dùng kỹ năng",
          "sf-backpack-pet-cooldown"
        )
      );
      if (inGarden) {
        const action = node("button", "↩ Cất vào ba lô", "sf-backpack-action");
        action.type = "button";
        action.title = "Đưa pet này về ba lô.";
        action.addEventListener("click", () => {
          void farmAction("store-pet", { instanceId: instance.instanceId });
        });
        card.append(action);
      } else if (gardenPetIds.length >= 10) {
        const swap = node("select", undefined, "sf-backpack-swap-select");
        swap.setAttribute("aria-label", `Chọn pet trong vườn để đổi với ${pet.name}`);
        const placeholder = node("option", "Chọn pet sẽ cất vào ba lô");
        placeholder.value = "";
        placeholder.selected = true;
        swap.append(placeholder);
        gardenPetIds.forEach((gardenPetId) => {
          const gardenPet = farm.pets.find((item) => item.instanceId === gardenPetId);
          const gardenPetConfig = FARM_CATALOG.pets.find((item) => item.id === gardenPet?.kind);
          if (!gardenPet || !gardenPetConfig) return;
          const option = node("option", `${gardenPetConfig.icon} ${gardenPetConfig.name}`);
          option.value = gardenPet.instanceId;
          swap.append(option);
        });
        const action = node("button", "🔄 Đổi với pet này", "sf-backpack-action");
        action.type = "button";
        action.dataset.farmOperation = "swap-garden-pet";
        action.dataset.incomingInstanceId = instance.instanceId;
        action.title = `Đưa ${pet.name} vào vườn và cất pet được chọn vào ba lô.`;
        action.disabled = swap.options.length < 2;
        action.addEventListener("click", () => {
          if (!swap.value) {
            showNotice("Chọn pet trong vườn muốn cất vào ba lô trước nhé.", true);
            return;
          }
          void farmAction("swap-garden-pet", {
            incomingInstanceId: instance.instanceId,
            outgoingInstanceId: swap.value
          });
        });
        card.append(swap, action);
      } else {
        const action = node("button", "🌿 Thả vào vườn", "sf-backpack-action");
        action.type = "button";
        action.title = "Thả pet này vào vườn. Pet trong ba lô không tính vào giới hạn 10 pet của vườn.";
        action.addEventListener("click", () => {
          void farmAction("place-pet", { instanceId: instance.instanceId });
        });
        card.append(action);
      }
      petGrid.append(card);
    });
    if (!petGrid.childElementCount) {
      petGrid.append(node("p", "Ba lô chưa có pet. Bạn có thể nhận pet từ ổ ấp trứng.", "sf-backpack-empty"));
    }
    petsSection.append(petGrid);
    content.append(petsSection);

    const seedsSection = node("section", undefined, "sf-backpack-section sf-backpack-seed-section");
    const seedsHeading = node("div", undefined, "sf-backpack-section-heading");
    seedsHeading.append(node("h4", "🌱 Hạt giống"), node("small", "Chọn hạt rồi gieo vào ô đất trống"));
    seedsSection.append(seedsHeading);
    const seedGrid = node("div", undefined, "sf-backpack-grid sf-backpack-seeds");
    seeds.filter((seed) => (Number(farm.seeds?.[seed.id]) || 0) > 0).forEach((seed) => {
      const count = Math.max(0, Number(farm.seeds?.[seed.id]) || 0);
      const selected = selectedFarmSeedId === seed.id;
      const card = node("article", undefined, `sf-backpack-card sf-backpack-seed${count ? "" : " is-empty"}${selected ? " is-selected" : ""}`);
      card.append(
        createSeedIllustration(seed),
        node("strong", seed.name),
        node("small", `×${count} · ${FARM_CATALOG.rarities?.[seed.rarity]?.label || seed.rarity}`)
      );
      const action = node("button", selected ? "✓ Đang chọn" : "Chọn gieo", "sf-backpack-action");
      action.type = "button";
      action.disabled = count < 1;
      action.addEventListener("click", () => {
        if (!count) return;
        selectedFarmSeedId = seed.id;
        const selector = document.getElementById("sf-seed-kind");
        if (selector) selector.value = seed.id;
        renderFarmBackpack();
        closeFarmBackpack();
        showNotice(`Đã chọn hạt ${seed.name}. Chọn ô đất trống để gieo nhé.`);
      });
      card.append(action);
      seedGrid.append(card);
    });
    if (!seedGrid.childElementCount) {
      seedGrid.append(node("p", "Ba lô chưa có hạt giống. Hạt mới mua sẽ xuất hiện ở đây.", "sf-backpack-empty"));
    }
    seedsSection.append(seedGrid);
    content.append(seedsSection);

    const produceSection = node("section", undefined, "sf-backpack-section");
    const produceHeading = node("div", undefined, "sf-backpack-section-heading");
    produceHeading.append(node("h4", "🌾 Nông sản"), node("small", "Cất ở ba lô · xem tại quầy thẩm định"));
    produceSection.append(produceHeading);
    const produceGrid = node("div", undefined, "sf-backpack-grid sf-backpack-produce");
    produceCatalog.forEach((produce) => {
      const quantity = Math.max(0, Number(farm.produce?.[produce.id]) || 0);
      if (!quantity) return;
      const card = node("article", undefined, "sf-backpack-card sf-backpack-produce-card");
      card.append(
        node("span", produce.icon, "sf-backpack-item-icon"),
        node("strong", `${produce.name} × ${quantity}`),
        node("small", `${produce.sellGems} 💎/đơn vị · Cung cấp cho quầy bán`)
      );
      produceGrid.append(card);
    });
    if (!produceGrid.childElementCount) {
      produceGrid.append(node("p", "Chưa có nông sản. Quả thu hoạch sẽ được cất ở đây.", "sf-backpack-empty"));
    }
    produceSection.append(produceGrid);
    content.append(produceSection);
  }

  function getFarmProduceCatalog() {
    const catalog = new Map((FARM_CATALOG.seeds || []).map((seed) => [seed.id, {
      id: seed.id,
      name: seed.name,
      icon: seed.icon,
      sellGems: seed.sellGems
    }]));
    const animalProducts = {
      egg: ["Trứng gà", "🥚"],
      milk: ["Sữa", "🥛"],
      wool: ["Len", "🧶"],
      honey: ["Mật ong", "🍯"]
    };
    Object.values(ANIMALS).forEach((animal) => {
      if (!catalog.has(animal.product) && animalProducts[animal.product]) {
        catalog.set(animal.product, {
          id: animal.product,
          name: animalProducts[animal.product][0],
          icon: animalProducts[animal.product][1],
          sellGems: animal.sellGems
        });
      }
    });
    return catalog;
  }

  function createSeedIllustration(seed) {
    const namespace = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(namespace, "svg");
    const safeId = `seed-${String(seed.id).replace(/[^a-z0-9-]/gi, "")}`;
    svg.setAttribute("viewBox", "0 0 64 64");
    svg.setAttribute("class", "sf-seed-illustration");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", seed.name);
    const add = (tag, attributes) => {
      const element = document.createElementNS(namespace, tag);
      Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, value));
      svg.append(element);
      return element;
    };
    const defs = document.createElementNS(namespace, "defs");
    const gradient = document.createElementNS(namespace, "linearGradient");
    gradient.setAttribute("id", safeId);
    gradient.setAttribute("x1", "0");
    gradient.setAttribute("y1", "0");
    gradient.setAttribute("x2", "1");
    gradient.setAttribute("y2", "1");
    const berry = /berry|grape|strawberry|blueberry/i.test(seed.id);
    const flower = /flower|lily|lotus|tulip|orchid|crocus|daffodil|saffron|bloom/i.test(`${seed.id} ${seed.name}`);
    const green = /bamboo|cactus|fern|beanstalk|branch/i.test(seed.id);
    const colors = berry
      ? ["#b663d8", "#613dba"]
      : flower
        ? ["#ff94c2", "#eb4c83"]
        : green
          ? ["#8ccf6b", "#398348"]
          : /carrot|pumpkin|corn|pepper|mango|orange|yuzu|coconut/i.test(seed.id)
            ? ["#ffc45c", "#e36e32"]
            : ["#ff9b74", "#d84e58"];
    [["0%", colors[0]], ["100%", colors[1]]].forEach(([offset, color]) => {
      const stop = document.createElementNS(namespace, "stop");
      stop.setAttribute("offset", offset);
      stop.setAttribute("stop-color", color);
      gradient.append(stop);
    });
    defs.append(gradient);
    svg.append(defs);
    add("ellipse", { cx: "32", cy: "55", rx: "16", ry: "3.5", fill: "#496b3c", opacity: ".14" });

    if (flower) {
      add("path", { d: "M32 55V31", stroke: "#4c9a56", "stroke-width": "4", "stroke-linecap": "round" });
      add("path", { d: "M31 46c-8-8-13-3-13-3 5 9 10 8 13 7m3-8c8-8 13-3 13-3-5 9-10 8-13 7", fill: "#76bd61", stroke: "#4c9a56", "stroke-width": "1.5", "stroke-linejoin": "round" });
      [[32,17,6,11,0],[22,22,6,10,-42],[42,22,6,10,42],[25,30,6,9,-62],[39,30,6,9,62]].forEach(([cx, cy, rx, ry, rotate]) =>
        add("ellipse", { cx, cy, rx, ry, fill: `url(#${safeId})`, stroke: "#fff3f6", "stroke-width": "1.4", transform: `rotate(${rotate} ${cx} ${cy})` })
      );
      add("circle", { cx: "32", cy: "24", r: "5", fill: "#ffd86c", stroke: "#edab3c", "stroke-width": "1.5" });
    } else if (berry) {
      add("path", { d: "M31 19c1-8 7-10 12-9-1 6-5 9-12 9m-1 1c-6-7-12-5-14-2 4 5 9 6 14 2", fill: "#73b85c", stroke: "#4d934a", "stroke-width": "1.5", "stroke-linejoin": "round" });
      [[24,27,9],[39,26,9],[18,39,9],[32,40,10],[46,39,9],[25,51,8],[39,51,8]].forEach(([cx, cy, r], index) =>
        add("circle", { cx, cy, r, fill: index % 2 ? `url(#${safeId})` : colors[0], stroke: "#fff", "stroke-width": "1.5" })
      );
      add("path", { d: "M20 24l5 4m9-7 4 5m-20 12 4 3m10-1 4 4m10-5 4 3m-20 10 3 3m11-3 3 3", stroke: "#fff", "stroke-width": "1.4", "stroke-linecap": "round", opacity: ".7" });
    } else if (/carrot/i.test(seed.id)) {
      add("path", { d: "M31 18c-2-9 2-12 5-14 3 5 1 10-1 14 6-8 12-7 15-6-2 7-8 10-15 10", fill: "#70b95d", stroke: "#4a914c", "stroke-width": "1.5", "stroke-linejoin": "round" });
      add("path", { d: "M17 23c7-8 22-8 30 1L32 57c-2 4-5 4-7 0L15 31c-1-3 0-6 2-8Z", fill: `url(#${safeId})`, stroke: "#d7682e", "stroke-width": "1.8" });
      add("path", { d: "m21 31 8 3m-5 5 6 2m-3 6 4 1", stroke: "#ffd47d", "stroke-width": "2", "stroke-linecap": "round" });
    } else if (/pumpkin/i.test(seed.id)) {
      add("path", { d: "M31 20c-12-8-25 2-24 18 0 13 10 19 25 15 15 4 25-2 25-15 1-16-12-26-25-18Z", fill: `url(#${safeId})`, stroke: "#d57434", "stroke-width": "1.8" });
      add("path", { d: "M32 21c-8 1-11 10-11 18 0 7 4 12 11 14m0-32c8 1 11 10 11 18 0 7-4 12-11 14m0-34v34", fill: "none", stroke: "#ffcf72", "stroke-width": "2", opacity: ".85" });
      add("path", { d: "M30 20c0-6 3-9 8-9 0 4-1 7-4 10", fill: "#57944b", stroke: "#417b41", "stroke-width": "1.5" });
    } else if (/mushroom/i.test(seed.id)) {
      add("path", { d: "M26 35h13l4 19c0 3-20 3-20 0l3-19Z", fill: "#fff1d2", stroke: "#c59b72", "stroke-width": "1.6" });
      add("path", { d: "M8 34c1-14 12-23 24-23s23 9 24 23c-9 5-39 5-48 0Z", fill: `url(#${safeId})`, stroke: "#bd5261", "stroke-width": "1.8" });
      [[22,24,2.4],[34,19,2.8],[43,29,2.1],[17,32,1.8]].forEach(([cx, cy, r]) => add("circle", { cx, cy, r, fill: "#fff3e8" }));
    } else if (/cactus/i.test(seed.id)) {
      add("path", { d: "M29 55V19c0-7 11-7 11 0v9h5v-6c0-6 9-6 9 0v13c0 5-4 8-9 8h-5v12H29Zm0-29H22v-7c0-6-9-6-9 0v17c0 5 4 8 9 8h7", fill: `url(#${safeId})`, stroke: "#3d8149", "stroke-width": "2", "stroke-linejoin": "round" });
      add("path", { d: "M34 22v3m0 8v3m0 8v3m10-13v3m-26-8v3", stroke: "#e5f5c5", "stroke-width": "1.8", "stroke-linecap": "round" });
    } else {
      add("path", { d: "M32 17c-4-7 1-12 8-12-1 6-3 9-8 12m-1 1c-7-7-14-4-16 0 5 5 11 5 16 0", fill: "#74b85b", stroke: "#4c9148", "stroke-width": "1.5", "stroke-linejoin": "round" });
      add("path", { d: "M32 18c-4 0-8 3-11 7-8 10-6 23 3 29 5 3 11 3 16 0 9-6 11-19 3-29-3-4-7-7-11-7Z", fill: `url(#${safeId})`, stroke: colors[1], "stroke-width": "1.8" });
      add("path", { d: "M24 28c3-4 7-6 11-6", fill: "none", stroke: "#fff", "stroke-width": "3", "stroke-linecap": "round", opacity: ".62" });
      add("path", { d: "M32 18c0-5 2-7 5-9", fill: "none", stroke: "#5b994c", "stroke-width": "2", "stroke-linecap": "round" });
    }
    return node("span", undefined, "sf-backpack-item-icon").appendChild(svg).parentElement;
  }

  function renderFarm() {
    if (!farm) return;
    normalizeGardenPetIds(farm);
    const weather = WEATHER[farm.weather] || WEATHER.sunny;
    const scene = document.getElementById("sf-farm-scene");
    if (!scene) return;
    const availableSeeds = FARM_CATALOG.seeds.filter((seed) => (Number(farm.seeds?.[seed.id]) || 0) > 0);
    const selectedSeed = renderFarmSeedPicker(availableSeeds);
    scene.dataset.weather = farm.weather || "sunny";
    document.getElementById("sf-weather").replaceChildren(
      node("span", weather.icon),
      node("strong", `${weather.label} · ${weather.summary} · đổi mỗi 30 phút`)
    );
    const meta = document.getElementById("sf-farm-meta");
    meta.replaceChildren();
    const seedCount = Object.values(farm.seeds || {}).reduce((sum, count) => sum + Math.max(0, Number(count) || 0), 0);
    const eggCount = Object.values(farm.eggs || {}).reduce((sum, count) => sum + Math.max(0, Number(count) || 0), 0);
    [
      ["💎", `${Number(profile?.gems) || 0}`, "Kim cương"],
      ["🌱", `${seedCount}`, "Hạt giống"],
      ["🥚", `${eggCount} · ${(farm.pets || []).length}`, "Trứng · Pet"],
      ["🐓", `${(farm.animals || []).length}/10`, "Vật nuôi"]
    ].forEach(([icon, amount, label]) => {
      const stat = node("div", undefined, "sf-farm-hud-item");
      stat.append(node("span", icon), node("strong", amount), node("small", label));
      meta.append(stat);
    });
    const produce = Object.entries(farm.produce || {}).filter(([, count]) => Number(count) > 0)
      .map(([id, count]) => `${FARM_CATALOG.seeds.find((seed) => seed.id === id)?.name || id} ×${count}`).join(" · ");
    const barnTitle = document.querySelector(".sf-barn .sf-garden-title small");
    if (barnTitle) barnTitle.textContent = `Chuồng nhỏ ấm áp · ${(farm.animals || []).length}/10 bạn`;
    const gardenTitle = document.querySelector(".sf-farm-scene > .sf-garden-title small");
    if (gardenTitle) gardenTitle.textContent = produce ? `Kho nông sản · ${produce}` : "6 ô đất · cây cần thời gian lớn lên";
    const harvestAllRoot = document.getElementById("sf-harvest-all-action");
    const harvestAllButton = node(
      "button",
      `🧺 Thu hoạch tất cả · ${FARM_CATALOG.bulkHarvestCost} 💎`,
      "sf-game-action sf-harvest-all-button"
    );
    const readyCropCount = FARM_CATALOG.harvestReadyCrops(farm.plots || [], farm.produce || {}, Date.now()).harvestedCount;
    const gemBalance = Number(profile?.gems ?? localProfile().gems) || 0;
    harvestAllButton.type = "button";
    harvestAllButton.dataset.farmOperation = "harvest-all";
    harvestAllButton.disabled = readyCropCount === 0 || gemBalance < FARM_CATALOG.bulkHarvestCost;
    harvestAllButton.title = readyCropCount === 0
      ? "Chưa có cây nào đủ điều kiện thu hoạch."
      : gemBalance < FARM_CATALOG.bulkHarvestCost
        ? `Cần ${FARM_CATALOG.bulkHarvestCost} 💎 để thu hoạch tất cả.`
        : `Thu hoạch ${readyCropCount} cây đủ điều kiện với giá ${FARM_CATALOG.bulkHarvestCost} 💎.`;
    if (farmActionsInFlight.has("harvest-all")) {
      markFarmActionButtonPending(harvestAllButton, "harvest-all");
    }
    harvestAllButton.addEventListener("click", () => {
      if (harvestAllButton.disabled || harvestAllButton.getAttribute("aria-busy") === "true") return;
      const currentReadyCount = FARM_CATALOG.harvestReadyCrops(farm.plots || [], farm.produce || {}, Date.now()).harvestedCount;
      if (!currentReadyCount) {
        harvestAllButton.disabled = true;
        harvestAllButton.title = "Chưa có cây nào đủ điều kiện thu hoạch.";
        showNotice("Chưa có cây nào đủ điều kiện thu hoạch tất cả.", true);
        return;
      }
      if (!window.confirm(`Thu hoạch ${currentReadyCount} cây đủ điều kiện với giá ${FARM_CATALOG.bulkHarvestCost} kim cương?`)) return;
      void farmAction("harvest-all");
    });
    harvestAllRoot.replaceChildren(harvestAllButton);
    const plotRoot = document.getElementById("sf-plots");
    plotRoot.replaceChildren();
    (farm.plots || Array(6).fill(null)).forEach((crop, slot) => {
      const cropKind = crop?.kind === "rare" ? "rare" : "common";
      const cropSeed = crop && FARM_CATALOG.seeds.find((seed) => seed.id === crop.seedId);
      const plot = node("article", undefined, `sf-plot${crop ? ` sf-plot-growing sf-plot-${cropKind} sf-seed-${crop.seedId}` : ""}`);
      plot.dataset.farmSlot = String(slot);
      if (cropSeed) {
        plot.dataset.seed = cropSeed.id;
        plot.style.setProperty("--crop-hue", `${cropSeed.effectHue}deg`);
        plot.style.setProperty("--crop-duration", cropSeed.effectDuration);
      }
      plot.append(node("span", cropSeed?.icon || (crop ? CROP_ICONS[crop.kind] || "🌱" : "🟫"), "sf-plot-icon"));
      plot.append(node("strong", `Ô vườn ${slot + 1}`));
      if (!crop) {
        const plant = node("button", "＋ Gieo hạt", "sf-game-action");
        plant.type = "button";
        plant.dataset.farmOperation = "plant";
        plant.dataset.farmSlot = String(slot);
        plant.disabled = availableSeeds.length === 0;
        if (farmActionsInFlight.has(farmActionKey("plant", { slot }))) {
          markFarmActionButtonPending(plant, "plant");
        }
        plant.addEventListener("click", () => farmAction("plant", {
          slot,
          seedId: selectedFarmSeedId
        }));
        plot.append(plant);
      } else {
        const cropExhausted = FARM_CATALOG.isCropExhausted(crop, cropSeed);
        const growth = Number(crop.growMs) || cropSeed?.growMs || (crop.kind === "rare" ? 4 * 60 * 60 * 1000 : 60 * 60 * 1000);
        const percent = Math.min(100, Math.floor((Date.now() - crop.plantedAt) / growth * 100));
        plot.dataset.plantedAt = String(crop.plantedAt);
        plot.dataset.growthMs = String(growth);
        plot.dataset.watered = crop.wateredAt ? "true" : "false";
        plot.dataset.cropName = cropSeed?.name || "Cây trồng";
        plot.dataset.cropRegrowing = String(growth > (cropSeed?.growMs || growth));
        const progress = node("div", undefined, "sf-crop-progress");
        progress.setAttribute("role", "progressbar");
        progress.setAttribute("aria-label", `Ô vườn ${slot + 1}: tiến độ cây trồng`);
        progress.setAttribute("aria-valuemin", "0");
        progress.setAttribute("aria-valuemax", "100");
        progress.setAttribute("aria-valuenow", String(percent));
        const fill = node("i");
        fill.style.width = `${percent}%`;
        progress.append(fill);
        plot.append(node("small", cropExhausted
          ? `${cropSeed?.name || "Cây trồng"} · Đã thu hoạch hết, cây vẫn được giữ lại`
          : `${cropSeed?.name || "Cây trồng"} · ${growth > (cropSeed?.growMs || growth) ? "Lượt sau mọc chậm hơn · " : ""}${percent >= 100 ? "Trưởng thành" : `Đang lớn · ${percent}%`}`, "sf-crop-label"), progress);
        if (!cropExhausted && !crop.wateredAt) {
          const water = node("button", "💧 Tưới nước", "sf-game-action");
          water.type = "button";
          water.dataset.farmOperation = "water";
          water.dataset.farmSlot = String(slot);
          if (farmActionsInFlight.has(farmActionKey("water", { slot }))) {
            markFarmActionButtonPending(water, "water");
          }
          water.addEventListener("click", () => farmAction("water", { slot }));
          plot.append(water);
        }
        if (!cropExhausted) {
          const harvest = node("button", "🧺 Thu hoạch", "sf-game-action");
          harvest.textContent = cropSeed?.harvest === "multiple" ? "🧺 Thu hoạch quả" : "🧺 Thu hoạch cây";
          harvest.type = "button";
          harvest.dataset.action = "harvest";
          harvest.dataset.farmOperation = "harvest";
          harvest.dataset.farmSlot = String(slot);
          harvest.disabled = !FARM_CATALOG.canHarvestCrop(crop, cropSeed, Date.now(), farm.produce);
          if (farmActionsInFlight.has(farmActionKey("harvest", { slot }))) {
            markFarmActionButtonPending(harvest, "harvest");
          }
          harvest.addEventListener("click", () => farmAction("harvest", { slot }));
          plot.append(harvest);
        }
        const shovel = node("button", "Nhổ cây", "sf-game-action sf-shovel-action");
        shovel.type = "button";
        shovel.title = "Mỗi khu vườn có một chiếc xẻng dùng mãi mãi. Nhổ cây sẽ không hoàn lại hạt giống.";
        const shovelIcon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        shovelIcon.setAttribute("viewBox", "0 0 24 24");
        shovelIcon.setAttribute("aria-hidden", "true");
        shovelIcon.classList.add("sf-shovel-icon");
        const shovelBlade = document.createElementNS("http://www.w3.org/2000/svg", "path");
        shovelBlade.setAttribute("d", "M6.2 3.2a4 4 0 0 1 5.7 0l1.7 1.7-7 7-1.7-1.7a4 4 0 0 1 1.3-7Z");
        const shovelHandle = document.createElementNS("http://www.w3.org/2000/svg", "path");
        shovelHandle.setAttribute("d", "m11.2 7.6 8.6 8.6m-2.7 3.1 3.8-3.8");
        shovelHandle.setAttribute("fill", "none");
        shovelHandle.setAttribute("stroke", "currentColor");
        shovelHandle.setAttribute("stroke-width", "2.4");
        shovelHandle.setAttribute("stroke-linecap", "round");
        shovelIcon.append(shovelBlade, shovelHandle);
        shovel.prepend(shovelIcon);
        shovel.addEventListener("click", () => {
          if (!window.confirm(`Nhổ ${cropSeed?.name || "cây này"} khỏi ô ${slot + 1}? Cây sẽ bị bỏ và không hoàn lại hạt giống.`)) return;
          void farmAction("remove-crop", { slot });
        });
        plot.append(shovel);
      }
      plotRoot.append(plot);
    });
    renderFarmShop();
    renderEggIncubator();
    renderFarmMarket();
    renderFarmBackpack();
    const animalRoot = document.getElementById("sf-animals");
    animalRoot.replaceChildren();
    const pasture = document.getElementById("sf-roaming-animals");
    const pastureEmpty = document.getElementById("sf-pasture-empty");
    const pastureCount = document.getElementById("sf-pasture-count");
    if (pasture) {
      pasture.replaceChildren();
      (farm.animals || []).forEach((animal, index) => {
        const config = ANIMALS[animal.kind];
        if (!config) return;
        pasture.append(createRoamingFarmAnimal(config.icon, `${config.name} dạo chơi`, index, 16 + index * 2.5, animal.kind));
      });
      (farm.pets || []).filter((instance) => farm.gardenPetIds.includes(instance.instanceId)).forEach((instance, index) => {
        const config = FARM_CATALOG.pets.find((pet) => pet.id === instance.kind);
        if (!config) return;
        const petProgress = FARM_CATALOG.getPetLevelProgress(instance.experience);
        const hunger = Math.max(0, Math.min(100, Number(instance.hunger) || 0));
        const speedFactor = 0.65 + 0.35 * hunger / 100;
        const roamingDuration = (44 + index * 2.5) / speedFactor;
        const roamingPet = createRoamingFarmAnimal(
          config.icon,
          `${config.name} · Cấp ${petProgress.level} · No ${hunger}% · ${FARM_CATALOG.getPetPassiveDescription(config)}`,
          index + (farm.animals || []).length,
          roamingDuration,
          `farm-pet-${config.rarity}`
        );
        roamingPet.classList.add("sf-roaming-farm-pet");
        roamingPet.dataset.kind = `farm-pet-${config.rarity}`;
        roamingPet.dataset.instanceId = instance.instanceId;
        const passiveDescription = FARM_CATALOG.getPetPassiveDescription(config);
        const petDetails = `${config.name} · Cấp ${petProgress.level} · No ${hunger}%\nMô tả: ${config.ability}\nNội tại trong vườn: ${passiveDescription}\nDùng nút bên dưới để cho ăn hoặc cất pet.`;
        roamingPet.title = petDetails;
        roamingPet.setAttribute("role", "button");
        roamingPet.tabIndex = 0;
        roamingPet.setAttribute(
          "aria-label",
          `${petDetails.replaceAll("\n", ". ")} ${hunger < 100 && farm.petFood > 0 ? "Nhấn để cho ăn." : "Nhấn để cất vào ba lô."}`
        );
        const interactWithPet = () => {
          if (hunger < 100 && farm.petFood > 0) {
            if (farmActionsInFlight.has(farmActionKey("feed-pet", { instanceId: instance.instanceId }))) return;
            void farmAction("feed-pet", { instanceId: instance.instanceId });
            return;
          }
          if (farmActionsInFlight.has(farmActionKey("store-pet", { instanceId: instance.instanceId }))) return;
          void farmAction("store-pet", { instanceId: instance.instanceId });
        };
        roamingPet.addEventListener("click", interactWithPet);
        roamingPet.addEventListener("keydown", (event) => {
          if (event.key !== "Enter" && event.key !== " ") return;
          event.preventDefault();
          interactWithPet();
        });
        pasture.append(roamingPet);
      });
    }
    if (pastureCount) pastureCount.textContent = `${farm.gardenPetIds.length}/10 pet trong vườn`;
    const pastureControls = document.getElementById("sf-pasture-pet-controls");
    if (pastureControls) {
      pastureControls.replaceChildren();
      (farm.pets || []).filter((instance) => farm.gardenPetIds.includes(instance.instanceId)).forEach((instance) => {
        const config = FARM_CATALOG.pets.find((pet) => pet.id === instance.kind);
        if (!config) return;
        const chip = node("div", undefined, "sf-pasture-pet-chip");
        chip.dataset.instanceId = instance.instanceId;
        chip.tabIndex = 0;
        chip.setAttribute("role", "group");
        chip.setAttribute("aria-label", `${config.name} trong vườn. Chạm hoặc focus để hiện thao tác.`);
        chip.addEventListener("click", (event) => {
          if (event.target.closest("button")) return;
          chip.classList.toggle("is-actions-visible");
        });
        const progress = FARM_CATALOG.getPetLevelProgress(instance.experience);
        const hunger = Math.max(0, Math.min(100, Number(instance.hunger) || 0));
        const identity = node("div", undefined, "sf-pasture-pet-chip-info");
        identity.append(
          node("span", config.icon, "sf-pasture-pet-chip-icon"),
          node("strong", config.name),
          node("small", progress.experienceToNextLevel
            ? `Cấp ${progress.level} · ${progress.experience}/${progress.experienceToNextLevel} XP`
            : `Cấp ${progress.level} tối đa`),
          node("small", hunger <= 20 ? "Đói · kỹ năng yếu, đi chậm" : `No ${hunger}%`)
        );
        const hungerTrack = node("span", undefined, `sf-pet-hunger-track${hunger <= 20 ? " is-hungry" : ""}`);
        hungerTrack.setAttribute("role", "progressbar");
        hungerTrack.setAttribute("aria-label", `Độ no của ${config.name}: ${hunger}%`);
        hungerTrack.setAttribute("aria-valuemin", "0");
        hungerTrack.setAttribute("aria-valuemax", "100");
        hungerTrack.setAttribute("aria-valuenow", String(hunger));
        const hungerFill = node("i");
        hungerFill.style.width = `${hunger}%`;
        hungerTrack.append(hungerFill);
        identity.append(hungerTrack);
        chip.append(identity);
        const feed = node("button", "🍎", "sf-pasture-pet-feed");
        feed.type = "button";
        feed.dataset.farmOperation = "feed-pet";
        feed.dataset.instanceId = instance.instanceId;
        feed.title = `Cho ${config.name} ăn · 1 phần thức ăn`;
        feed.setAttribute("aria-label", feed.title);
        feed.disabled = hunger >= 100 || farm.petFood < 1
          || farmActionsInFlight.has(farmActionKey("feed-pet", { instanceId: instance.instanceId }));
        feed.addEventListener("click", () => void farmAction("feed-pet", { instanceId: instance.instanceId }));
        const store = node("button", "↩ Ba lô", "sf-pasture-pet-store");
        store.type = "button";
        store.title = `Cất ${config.name} vào ba lô`;
        store.disabled = farmActionsInFlight.has(farmActionKey("store-pet", { instanceId: instance.instanceId }));
        store.addEventListener("mouseenter", () => pasture?.querySelector(`.sf-roaming-farm-pet[data-instance-id="${instance.instanceId}"]`)?.classList.add("is-highlighted"));
        store.addEventListener("mouseleave", () => pasture?.querySelector(`.sf-roaming-farm-pet[data-instance-id="${instance.instanceId}"]`)?.classList.remove("is-highlighted"));
        store.addEventListener("click", () => {
          if (farmActionsInFlight.has(farmActionKey("store-pet", { instanceId: instance.instanceId }))) return;
          void farmAction("store-pet", { instanceId: instance.instanceId });
        });
        chip.append(feed, store);
        pastureControls.append(chip);
      });
      pastureControls.hidden = pastureControls.childElementCount === 0;
    }
    if (pastureEmpty) pastureEmpty.hidden = Boolean(farm.animals?.length || farm.gardenPetIds.length);
    if (farm.animals?.length) {
      const careCard = node("section", undefined, "sf-herd-care-card");
      const careIdentity = node("div", undefined, "sf-herd-care-identity");
      careIdentity.append(node("span", "🐾", "sf-herd-care-icon"));
      const careCopy = node("div", undefined, "sf-herd-care-copy");
      careCopy.append(
        node("strong", "Chăm sóc cả đàn"),
        node("small", "Một lượt sẽ chăm mọi vật nuôi đã sẵn sàng.")
      );
      careIdentity.append(careCopy);
      const careStatus = node("small", "", "sf-animal-care-status");
      const care = node("button", "🐾 Chăm cả đàn", "sf-feed-herd");
      care.type = "button";
      care.dataset.action = "care-all";
      care.title = "Chăm sóc tất cả vật nuôi đã đến lượt.";
      care.addEventListener("click", () => farmAction("care-all"));
      careCard.append(careIdentity, careStatus, care);
      animalRoot.append(careCard);
    } else {
      const empty = node("p", "Chưa có vật nuôi. Chọn bạn mới bên dưới để bắt đầu chăm sóc.", "sf-animal-care-status sf-herd-care-empty");
      animalRoot.append(empty);
    }
    const gardenPets = (farm.pets || []).filter((instance) => farm.gardenPetIds.includes(instance.instanceId));
    if (gardenPets.length) {
      const hungryCount = gardenPets.filter((pet) => Number(pet.hunger) < 100).length;
      const petCareCard = node("section", undefined, "sf-herd-care-card sf-pet-herd-care-card");
      const petCareIdentity = node("div", undefined, "sf-herd-care-identity");
      petCareIdentity.append(node("span", "🍎", "sf-herd-care-icon"));
      const petCareCopy = node("div", undefined, "sf-herd-care-copy");
      petCareCopy.append(
        node("strong", "Chăm cả đàn pet"),
        node("small", hungryCount
          ? `Cho ${hungryCount} pet đang đói ăn · tốn ${hungryCount} 🍎`
          : "Các pet trong vườn đều đã no.")
      );
      petCareIdentity.append(petCareCopy);
      const petCareStatus = node("small", `${farm.petFood || 0} 🍎 · học bài nhận thức ăn; mua ${FARM_CATALOG.petFeedPurchaseAmount} phần / ${FARM_CATALOG.petFeedGemCost} 💎 · đói 5%/giờ, cho ăn +${FARM_CATALOG.petFeedRestore}%`);
      petCareStatus.className = "sf-animal-care-status sf-pet-food-status";
      const feedAll = node("button", `🍎 Cho ăn cả đàn · ${hungryCount}`, "sf-feed-herd sf-feed-pet-herd");
      feedAll.type = "button";
      feedAll.dataset.farmOperation = "feed-all-pets";
      feedAll.disabled = !hungryCount || farm.petFood < hungryCount
        || farmActionsInFlight.has(farmActionKey("feed-all-pets"));
      feedAll.title = farm.petFood < hungryCount
        ? `Cần ${hungryCount} phần thức ăn; hiện có ${farm.petFood || 0}.`
        : "Mỗi pet đang đói dùng 1 phần thức ăn.";
      feedAll.addEventListener("click", () => void farmAction("feed-all-pets"));
      const buyFood = node("button", `Mua ${FARM_CATALOG.petFeedPurchaseAmount} 🍎 · ${FARM_CATALOG.petFeedGemCost} 💎`, "sf-buy-pet-food");
      buyFood.type = "button";
      buyFood.dataset.farmOperation = "buy-pet-food";
      buyFood.disabled = Number(profile?.gems ?? localProfile().gems) < FARM_CATALOG.petFeedGemCost
        || (Number(farm.petFood) || 0) + FARM_CATALOG.petFeedPurchaseAmount > 999
        || farmActionsInFlight.has(farmActionKey("buy-pet-food"));
      buyFood.addEventListener("click", () => void farmAction("buy-pet-food"));
      petCareCard.append(petCareIdentity, petCareStatus, feedAll, buyFood);
      animalRoot.append(petCareCard);
    }
    updateFarmAnimalActions();
    updateEggActions();
    scheduleFarmWeatherRefresh();
    renderFarmCompanion();
  }

  function updateCropProgress() {
    if (!document.body.classList.contains("sf-farm-screen-active")) return;
    updateFarmShopClock();
    document.querySelectorAll(".sf-plot[data-growth-ms]").forEach((plot) => {
      const growth = Number(plot.dataset.growthMs);
      const plantedAt = Number(plot.dataset.plantedAt);
      if (!Number.isFinite(growth) || growth <= 0 || !Number.isFinite(plantedAt)) return;
      const percent = Math.min(100, Math.max(0, Math.floor((Date.now() - plantedAt) / growth * 100)));
      const label = plot.querySelector(".sf-crop-label");
      const progress = plot.querySelector(".sf-crop-progress");
      const harvest = plot.querySelector('[data-action="harvest"]');
      const fill = progress?.querySelector("i");
      if (label) label.textContent = `${plot.dataset.cropName || "Cây trồng"} · ${plot.dataset.cropRegrowing === "true" ? "Lượt sau mọc chậm hơn · " : ""}${percent >= 100 ? "Trưởng thành" : `Đang lớn · ${percent}%`}`;
      if (progress) progress.setAttribute("aria-valuenow", String(percent));
      if (fill) fill.style.width = `${percent}%`;
      if (harvest && farmActionsInFlight.has(farmActionKey("harvest", {
        slot: Number(plot.dataset.farmSlot)
      }))) {
        markFarmActionButtonPending(harvest, "harvest");
      }
      if (harvest && harvest.getAttribute("aria-busy") !== "true") {
        harvest.disabled = percent < 100 || plot.dataset.watered !== "true";
      }
    });
    const harvestAll = document.querySelector('[data-farm-operation="harvest-all"]');
    if (harvestAll && farm) {
      const readyCount = FARM_CATALOG.harvestReadyCrops(farm.plots || [], farm.produce || {}, Date.now()).harvestedCount;
      const gems = Number(profile?.gems ?? localProfile().gems) || 0;
      const isPending = farmActionsInFlight.has("harvest-all");
      if (isPending) markFarmActionButtonPending(harvestAll, "harvest-all");
      harvestAll.disabled = isPending || readyCount === 0 || gems < FARM_CATALOG.bulkHarvestCost;
      harvestAll.title = readyCount === 0
        ? "Chưa có cây nào đủ điều kiện thu hoạch."
        : gems < FARM_CATALOG.bulkHarvestCost
          ? `Cần ${FARM_CATALOG.bulkHarvestCost} 💎 để thu hoạch tất cả.`
          : `Thu hoạch ${readyCount} cây đủ điều kiện với giá ${FARM_CATALOG.bulkHarvestCost} 💎.`;
    }
    updateEggIncubationProgress();
    updateFarmAnimalActions();
  }

  function updateFarmAnimalActions() {
    const care = document.querySelector(".sf-feed-herd");
    const status = document.querySelector(".sf-animal-care-status");
    if (!care || !farm?.animals?.length) return;
    const now = Date.now();
    const remaining = farm.animals
      .map((animal) => Number(animal.lastCareAt || 0) + ANIMAL_CARE_COOLDOWN_MS - now)
      .filter((value) => value > 0);
    care.disabled = remaining.length === farm.animals.length;
    if (status) {
      status.textContent = care.disabled
        ? `Cả đàn đã được chăm sóc · lượt kế tiếp sau ${formatRemainingTime(Math.min(...remaining))}`
        : `${farm.animals.length - remaining.length} / ${farm.animals.length} vật nuôi đang chờ chăm sóc`;
    }
    if (care) care.textContent = care.disabled ? "✓ Đã chăm cả đàn" : "🐾 Chăm cả đàn";
  }

  function formatRemainingTime(milliseconds) {
    const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainder = seconds % 60;
    return hours
      ? `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}:${remainder.toString().padStart(2, "0")}`
      : `${minutes.toString().padStart(2, "0")}:${remainder.toString().padStart(2, "0")}`;
  }

  function getIncubatingEggSummary(eggIds) {
    const counts = new Map();
    eggIds.forEach((eggId) => counts.set(eggId, (counts.get(eggId) || 0) + 1));
    return [...counts].map(([eggId, count]) => {
      const egg = FARM_CATALOG.eggs.find((item) => item.id === eggId);
      return `${count}× ${egg?.name || "Trứng"}`;
    }).join(" · ");
  }

  function renderEggIncubator() {
    const incubator = document.getElementById("sf-incubator");
    if (!incubator) return;
    incubator.replaceChildren();
    const heading = node("div", undefined, "sf-incubator-heading");
    heading.append(node("span", "🐣"), node("div", undefined, "sf-incubator-title"));
    heading.querySelector(".sf-incubator-title").append(
      node("strong", "Ổ ấp trong khu vườn"),
      node("small", "Trứng sẽ tiếp tục nở kể cả khi bạn rời khỏi trang.")
    );
    incubator.append(heading);
    const egg = farm?.incubatingEgg;
    if (!egg) {
      incubator.classList.add("sf-incubator-empty");
      incubator.append(node("p", "Ổ đang trống · Chọn 1–3 trứng trong kho; được phép trộn nhiều loại."));
      renderIncubatorEggSelection(incubator);
      updateEggActions();
      return;
    }

    incubator.classList.remove("sf-incubator-empty");
    const eggCount = Array.isArray(egg.pets) ? egg.pets.length : 1;
    const hatchCard = node("div", undefined, "sf-incubator-card");
    const eggIds = egg.eggIds || Array(eggCount).fill(egg.eggId);
    const eggIcons = [...new Set(eggIds)]
      .map((eggId) => FARM_CATALOG.eggs.find((item) => item.id === eggId)?.icon || "🥚")
      .join("");
    const eggIcon = node("span", eggIcons || "🥚", "sf-incubator-egg");
    const details = node("div", undefined, "sf-incubator-details");
    details.append(
      node("strong", getIncubatingEggSummary(eggIds), "sf-incubator-label"),
      node("small", "", "sf-incubator-countdown")
    );
    const progress = node("div", undefined, "sf-incubator-progress");
    progress.setAttribute("role", "progressbar");
    progress.setAttribute("aria-label", "Tiến độ nở của trứng");
    progress.setAttribute("aria-valuemin", "0");
    progress.setAttribute("aria-valuemax", "100");
    progress.append(node("i"));
    hatchCard.append(eggIcon, details, progress, createEggHatchButton());
    incubator.append(hatchCard);
    incubator.dataset.startedAt = String(egg.startedAt);
    incubator.dataset.hatchAt = String(egg.hatchAt);
    updateEggIncubationProgress();
  }

  function renderIncubatorEggSelection(incubator) {
    const availableEggs = FARM_CATALOG.eggs.filter((egg) => (Number(farm?.eggs?.[egg.id]) || 0) > 0);
    const selection = node("div", undefined, "sf-incubator-selection");
    selection.id = "sf-incubator-egg-selection";
    if (!availableEggs.length) {
      selection.append(node("small", "Chưa có trứng trong kho. Hãy ghé chợ nông trại để tìm trứng.", "sf-incubator-selection-count"));
    }
    availableEggs.forEach((egg) => {
      const row = node("div", undefined, "sf-incubator-egg-row");
      const identity = node("span", undefined, "sf-incubator-egg-identity");
      identity.append(
        node("span", egg.icon, "sf-incubator-egg-small"),
        node("span", undefined, "sf-incubator-details")
      );
      identity.lastElementChild.append(
        node("strong", egg.name),
        node("small", `Trong kho: ${farm.eggs[egg.id]}`)
      );
      const controls = node("span", undefined, "sf-incubator-egg-controls");
      const minus = node("button", "−", "sf-game-action sf-incubator-egg-minus");
      minus.type = "button";
      minus.setAttribute("aria-label", `Bớt một quả ${egg.name}`);
      const quantity = node("strong", "0", "sf-incubator-quantity");
      quantity.dataset.eggId = egg.id;
      quantity.setAttribute("aria-label", `Số ${egg.name} được chọn`);
      const plus = node("button", "+", "sf-game-action sf-incubator-egg-plus");
      plus.type = "button";
      plus.setAttribute("aria-label", `Thêm một quả ${egg.name}`);
      minus.addEventListener("click", () => {
        quantity.textContent = String(Math.max(0, (Number(quantity.textContent) || 0) - 1));
        updateEggActions();
      });
      plus.addEventListener("click", () => {
        quantity.textContent = String(Math.min(
          Number(farm?.eggs?.[egg.id]) || 0,
          (Number(quantity.textContent) || 0) + 1
        ));
        updateEggActions();
      });
      controls.append(minus, quantity, plus);
      row.append(identity, controls);
      selection.append(row);
    });
    if (availableEggs.length) {
      selection.append(node("small", "Chọn tối đa 3 quả từ kho của bạn; có thể trộn nhiều loại.", "sf-incubator-selection-count"));
      selection.lastElementChild.id = "sf-incubator-selection-count";
    }
    selection.append(createEggHatchButton());
    incubator.append(selection);
  }

  function createEggHatchButton() {
    const button = node("button", "🥚 Chọn trứng để ấp", "sf-game-action sf-incubator-claim");
    button.id = "sf-hatch-egg";
    button.type = "button";
    button.addEventListener("click", () => {
      const incubating = farm?.incubatingEgg;
      const action = incubating ? "collect-hatched-egg" : "hatch-egg";
      if (incubating && Date.now() < Number(incubating.hatchAt)) return;
      const eggs = [...document.querySelectorAll(".sf-incubator-quantity")]
        .flatMap((input) => Array.from(
          { length: Number(input.textContent) || 0 },
          () => input.dataset.eggId
        ));
      void farmAction(action, { eggs });
    });
    return button;
  }

  function updateEggIncubationProgress() {
    const incubator = document.getElementById("sf-incubator");
    const egg = farm?.incubatingEgg;
    if (!incubator || !egg) {
      updateEggActions();
      return;
    }
    const eggCount = Array.isArray(egg.pets) ? egg.pets.length : 1;
    const startedAt = Number(egg.startedAt);
    const hatchAt = Number(egg.hatchAt);
    const duration = Math.max(1, hatchAt - startedAt);
    const now = Date.now();
    const remaining = Math.max(0, hatchAt - now);
    const percent = Math.min(100, Math.max(0, Math.floor((now - startedAt) / duration * 100)));
    const label = incubator.querySelector(".sf-incubator-countdown");
    const fill = incubator.querySelector(".sf-incubator-progress i");
    const progress = incubator.querySelector(".sf-incubator-progress");
    const claim = incubator.querySelector(".sf-incubator-claim");
    const hasCollectionSpace = (farm?.pets || []).length + eggCount <= 100;
    if (label) {
      label.textContent = remaining
        ? `Còn ${formatRemainingTime(remaining)} · ${percent}%`
        : "Đã nở! Pet đang chờ bạn.";
    }
    if (fill) fill.style.width = `${percent}%`;
    if (progress) progress.setAttribute("aria-valuenow", String(percent));
    if (claim) {
      claim.disabled = remaining > 0;
      claim.textContent = remaining
        ? "Chờ trứng nở"
        : !hasCollectionSpace
          ? "Bộ sưu tập đầy · Nhận pet"
          : farmActionsInFlight.has(farmActionKey("collect-hatched-egg"))
            ? "🐣 Đang nhận pet…"
            : "🐣 Nhận pet vào ba lô";
    }
    const eggIcon = incubator.querySelector(".sf-incubator-egg");
    if (eggIcon) eggIcon.classList.toggle("sf-egg-ready", remaining === 0);
    const eggLabel = incubator.querySelector(".sf-incubator-label");
    if (eggLabel) eggLabel.textContent = getIncubatingEggSummary(egg.eggIds || Array(eggCount).fill(egg.eggId));
    updateEggActions();
  }

  function renderFarmMarket() {
    const market = document.getElementById("sf-farm-market");
    if (!market) return;
    market.hidden = !farmMarketOpen;
    const toggle = document.getElementById("sf-toggle-farm-market");
    if (toggle) {
      toggle.setAttribute("aria-expanded", String(farmMarketOpen));
      toggle.textContent = farmMarketOpen ? "Đóng quầy bán" : "💰 Quầy thẩm định & bán";
    }
    if (!farmMarketOpen) {
      market.replaceChildren();
      return;
    }
    market.replaceChildren();
    const heading = node("div", undefined, "sf-farm-market-heading");
    heading.append(node("span", "💰"), node("div", undefined, "sf-incubator-title"));
    heading.querySelector(".sf-incubator-title").append(
      node("strong", "Quầy thẩm định & bán"),
      node("small", "Xem giá trước khi xác nhận. Bán pet, nông sản hoặc cây đang trồng tại đây.")
    );
    market.append(heading);

    const petsSection = node("div", undefined, "sf-market-section");
    petsSection.append(node("h4", `🐾 Pet trong nông trại · ${(farm?.pets || []).length}`));
    const petGrid = node("div", undefined, "sf-market-grid");
    (farm?.pets || []).forEach((instance) => {
      const pet = FARM_CATALOG.pets.find((item) => item.id === instance.kind);
      if (!pet) return;
      const equipped = (farm?.equippedPets || []).includes(instance.instanceId);
      const card = node("article", undefined, "sf-market-card");
      card.append(
        node("span", pet.icon, "sf-market-icon"),
        node("strong", pet.name),
        node("small", `${FARM_CATALOG.rarities[pet.rarity]?.label || pet.rarity} · Giá thẩm định ${pet.sellGems} 💎`)
      );
      const sell = node("button", equipped ? "Gỡ pet khỏi đội hình trước" : `Bán · +${pet.sellGems} 💎`, "sf-game-action sf-market-sell");
      sell.type = "button";
      sell.disabled = equipped;
      sell.addEventListener("click", () => {
        if (!window.confirm(`Thẩm định ${pet.name}: giá cố định ${pet.sellGems} 💎. Bán pet này?`)) return;
        void farmAction("sell-farm-pet", { instanceId: instance.instanceId });
      });
      card.append(sell);
      petGrid.append(card);
    });
    if (!petGrid.childElementCount) petGrid.append(node("p", "Chưa có pet trong nông trại để bán."));
    petsSection.append(petGrid);
    market.append(petsSection);

    const produceSection = node("div", undefined, "sf-market-section");
    produceSection.append(node("h4", "🌾 Nông sản trong ba lô"));
    const produceGrid = node("div", undefined, "sf-market-grid");
    getFarmProduceCatalog().forEach((produce) => {
      const quantity = Math.max(0, Number(farm?.produce?.[produce.id]) || 0);
      if (!quantity) return;
      const total = quantity * produce.sellGems;
      const card = node("article", undefined, "sf-market-card");
      card.append(
        node("span", produce.icon, "sf-market-icon"),
        node("strong", produce.name),
        node("small", `Còn ×${quantity} · ${produce.sellGems} 💎/đơn vị · Bán hết +${total} 💎`)
      );
      const sell = node("button", `Bán tất cả · +${total} 💎`, "sf-game-action sf-market-sell");
      sell.type = "button";
      sell.addEventListener("click", () => {
        if (!window.confirm(`Bán tất cả ${quantity} ${produce.name} với giá ${total} 💎?`)) return;
        void farmAction("sell-produce", { seedId: produce.id });
      });
      card.append(sell);
      produceGrid.append(card);
    });
    if (!produceGrid.childElementCount) produceGrid.append(node("p", "Ba lô chưa có nông sản để bán."));
    produceSection.append(produceGrid);
    market.append(produceSection);

    const cropSection = node("div", undefined, "sf-market-section");
    cropSection.append(node("h4", "🌱 Cây đang trồng"));
    const cropGrid = node("div", undefined, "sf-market-grid");
    (farm?.plots || []).forEach((crop, slot) => {
      if (!crop) return;
      const seed = FARM_CATALOG.seeds.find((item) => item.id === crop.seedId);
      if (!seed) return;
      const price = seed.sellGems || 1;
      const card = node("article", undefined, "sf-market-card");
      card.append(
        node("span", seed.icon, "sf-market-icon"),
        node("strong", `${seed.name} · Ô ${slot + 1}`),
        node("small", `Giá thẩm định cố định: ${price} 💎`)
      );
      const sell = node("button", `Bán cây · +${price} 💎`, "sf-game-action sf-market-sell");
      sell.type = "button";
      sell.addEventListener("click", () => {
        if (!window.confirm(`Thẩm định ${seed.name}: ${price} 💎. Bán cây ở ô ${slot + 1}?`)) return;
        void farmAction("sell-crop", { slot });
      });
      card.append(sell);
      cropGrid.append(card);
    });
    if (!cropGrid.childElementCount) cropGrid.append(node("p", "Chưa có cây đang trồng để bán."));
    cropSection.append(cropGrid);
    market.append(cropSection);

  }

  function animateFarmAction(operation, slot) {
    const scene = document.getElementById("sf-farm-scene");
    if (!scene) return;
    scene.classList.remove("sf-action-success");
    window.requestAnimationFrame(() => scene.classList.add("sf-action-success"));
    window.setTimeout(() => scene.classList.remove("sf-action-success"), 700);

    const plotEffects = {
      plant: "sf-plot-just-planted",
      water: "sf-plot-just-watered",
      harvest: "sf-plot-just-harvested",
      "remove-crop": "sf-plot-just-harvested"
    };
    const effect = plotEffects[operation];
    const plot = Number.isInteger(Number(slot))
      ? document.querySelectorAll(".sf-plot")[Number(slot)]
      : null;
    if (!effect || !plot) return;

    plot.classList.remove(effect);
    void plot.offsetWidth;
    plot.classList.add(effect);
    window.setTimeout(() => plot.classList.remove(effect), 1200);
  }

  function renderFarmCompanion() {
    const target = document.getElementById("sf-farm-companion");
    if (!target) return;
    const current = profile || localProfile();
    const companionState = app?.getPetState?.() || app?.getState?.() || {};
    const icon = document.getElementById("sf-companion-icon");
    const roamingCompanion = document.getElementById("sf-roaming-companion");
    const companionIcons = { cat: "🐱", dog: "🐶", rabbit: "🐰", dragon: "🐲", robot: "🤖" };
    const selectedPet = current.pet || companionState.pet || "";
    if (roamingCompanion) {
      const companionIcon = document.getElementById("sf-roaming-companion-icon");
      if (companionIcon) companionIcon.textContent = PETS[selectedPet] || companionIcons[selectedPet] || "";
      roamingCompanion.dataset.kind = selectedPet || "";
      const companionHunger = Math.max(0, Math.min(100, Number(companionState.hunger) || 0));
      roamingCompanion.classList.toggle("sf-companion-tired", Boolean(selectedPet) && companionHunger <= 20);
      roamingCompanion.classList.toggle("sf-companion-exhausted", Boolean(selectedPet) && companionHunger <= 0);
      roamingCompanion.hidden = !selectedPet;
    }
    if (icon) icon.textContent = PETS[selectedPet] || companionIcons[selectedPet] || "🐾";
    target.replaceChildren();
    if (!selectedPet) {
      target.textContent = "Chọn một pet trong hồ sơ để bạn ấy cùng dạo chơi và nhận thức ăn khi học.";
      return;
    }

    const hunger = Math.max(0, Math.min(100, Number(companionState.hunger) || 0));
    const food = Math.max(0, Number(companionState.food) || 0);
    const mood = hunger <= 0
      ? "Đói lả · đang nghỉ ngơi"
      : hunger <= 20
        ? "Đang đói · cần thêm thức ăn"
        : hunger <= 50
          ? "Hơi đói · học đúng để kiếm 🍎"
          : "No bụng · vui vẻ dạo chơi";
    const details = node("span", undefined, "sf-companion-details");
    details.append(
      node("strong", `${mood} · ${food} 🍎`, "sf-companion-mood"),
      node("span", "", "sf-companion-hunger-track")
    );
    const progress = details.querySelector(".sf-companion-hunger-track");
    progress.setAttribute("role", "progressbar");
    progress.setAttribute("aria-label", `Độ no của pet: ${hunger}%`);
    progress.setAttribute("aria-valuemin", "0");
    progress.setAttribute("aria-valuemax", "100");
    progress.setAttribute("aria-valuenow", String(hunger));
    const fill = node("i", undefined, hunger <= 20 ? "sf-hunger-low" : hunger <= 50 ? "sf-hunger-mid" : "");
    fill.style.width = `${hunger}%`;
    progress.append(fill);
    details.append(node("small", hunger <= 0
    ? "Pet đồng hành không bị mất; học đúng để nhận thức ăn và giúp bạn ấy no lại."
    : "Pet đồng hành: đúng 1 câu nhận 1 🍎 · độ no giảm nhẹ theo giờ."));
    const feed = node("button", "🍎 Cho pet đồng hành ăn", "sf-game-action sf-feed-companion");
    feed.type = "button";
    feed.title = "Dùng 1 quả táo trong túi thức ăn cho pet đồng hành.";
    feed.disabled = food < 1 || hunger >= 100;
    feed.addEventListener("click", () => {
      if (app?.feedPet?.()) renderFarmCompanion();
    });
    target.append(details, feed);
  }

  async function createPoll(root, lessonId, title, insertAfter = null, revealWhenReady = false, publicSection = false) {
    lessonId = normalizePollId(lessonId);
    if (!root?.isConnected || [...document.querySelectorAll(".sf-poll")].some((poll) => poll.dataset.lessonId === lessonId)) return;
    const anchor = node("span", undefined, "sf-poll-anchor");
    anchor.tabIndex = -1;
    anchor.setAttribute("aria-hidden", "true");
    if (insertAfter?.parentElement === root) insertAfter.after(anchor);
    else root.append(anchor);
    const overlay = publicSection ? null : node("div", undefined, "sf-poll-overlay");
    overlay?.setAttribute("role", "presentation");
    const panel = node("section", undefined, "sf-poll");
    panel.classList.add(publicSection ? "sf-poll-public" : "sf-poll-dialog");
    panel.tabIndex = -1;
    panel.setAttribute("role", publicSection ? "region" : "dialog");
    if (!publicSection) panel.setAttribute("aria-modal", "true");
    panel.dataset.lessonId = lessonId;
    const header = node("div", undefined, "sf-poll-head");
    const heading = node("h3", "💬 Chia sẻ cảm nhận");
    heading.id = `sf-poll-title-${lessonId}`;
    panel.setAttribute("aria-labelledby", heading.id);
    const collapseButton = publicSection ? null : node("button", "Để sau", "sf-poll-toggle");
    if (collapseButton) {
      collapseButton.type = "button";
      collapseButton.setAttribute("aria-expanded", "true");
      header.append(heading, collapseButton);
    } else {
      heading.textContent = "💬 Góp ý & đánh giá StudyMap";
      panel.setAttribute("aria-label", "Góp ý và đánh giá công khai StudyMap");
      header.append(heading);
    }
    panel.append(header);
    panel.append(node("p", publicSection
      ? "Bạn thấy StudyMap thế nào? Bình chọn và xem kết quả chung của mọi người."
      : `Sau "${title}", bạn yêu thích điểm nào? Có thể bỏ qua hoặc thu gọn.`));
    const publicPollHint = user
      ? "Cảm ơn bạn đã đăng nhập! Mỗi lần gửi là một lượt bình chọn; trong mỗi lượt có thể chọn nhiều điểm."
      : "Đăng nhập Google miễn phí để lưu tiến độ, nhận quà hằng ngày +5 💎 và hồi 5 ❤️, đồng thời gửi bình chọn vào thống kê chung.";
    panel.append(node("small", publicSection
      ? publicPollHint
      : "Không bắt buộc · Có thể chọn nhiều điểm yêu thích", "sf-poll-hint"));
    const choices = node("div", undefined, "sf-poll-choices");
    Object.entries(OPTION_LABELS).forEach(([key, label]) => {
      const wrapper = node("label", undefined, "sf-poll-option");
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.value = key;
      checkbox.setAttribute("aria-label", label);
      wrapper.append(checkbox, node("span", label));
      choices.append(wrapper);
    });
    const satisfactionLabel = node("label", "Mức độ hài lòng chung", "sf-satisfaction");
    const satisfaction = document.createElement("select");
    satisfaction.id = `sf-satisfaction-${lessonId}`;
    satisfaction.required = true;
    const satisfactionPlaceholder = node("option", "Chọn mức độ hài lòng");
    satisfactionPlaceholder.value = "";
    satisfactionPlaceholder.disabled = true;
    satisfactionPlaceholder.selected = true;
    satisfaction.append(satisfactionPlaceholder);
    ["1 · Chưa hài lòng", "2 · Tạm ổn", "3 · Bình thường", "4 · Hài lòng", "5 · Rất hài lòng"].forEach((label, index) => {
      const option = node("option", label);
      option.value = String(index + 1);
      satisfaction.append(option);
    });
    satisfactionLabel.append(satisfaction);
    const voteButton = node("button", "Gửi bình chọn", "nut-chinh");
    voteButton.type = "button";
    const skipButton = publicSection ? null : node("button", "Bỏ qua", "nut-phu");
    if (skipButton) {
      skipButton.type = "button";
    }
    const voteStatus = node("p", "", "sf-status");
    voteStatus.setAttribute("role", "status");
    voteStatus.setAttribute("aria-live", "polite");
    const stats = node("div", undefined, "sf-poll-results");
    const details = node("details", undefined, "sf-feedback-details");
    if (publicSection) details.id = "binh-luan-gop-y";
    details.open = true;
    const summary = node("summary", "Góp ý cải thiện");
    const form = node("div", undefined, "sf-feedback-form");
    const textarea = document.createElement("textarea");
    textarea.maxLength = 500;
    textarea.rows = 3;
    textarea.setAttribute("aria-label", "Nội dung góp ý");
    textarea.placeholder = "Chia sẻ mong muốn hoặc ý tưởng của bạn…";
    const moderationHint = node("small", "Góp ý sẽ hiển thị công khai dưới tên hồ sơ của bạn. Vì vậy, hãy tránh ghi số điện thoại hoặc địa chỉ; nội dung được AI kiểm tra trước khi đăng.", "sf-feedback-hint");
    const submit = node("button", "Gửi góp ý", "nut-phu");
    submit.type = "button";
    const feedbackStatus = node("p", "", "sf-status");
    feedbackStatus.setAttribute("role", "status");
    feedbackStatus.setAttribute("aria-live", "polite");
    const feedbackList = node("ul", undefined, "sf-feedback-list");
    const feedbackSection = node("section", undefined, "sf-feedback-section");
    const feedbackHeading = node("div", undefined, "sf-feedback-heading");
    feedbackHeading.append(
      node("strong", "Góp ý văn minh của người học"),
      node("span", "Đang tải…", "sf-feedback-count")
    );
    feedbackSection.append(feedbackHeading, feedbackList);
    form.append(textarea, moderationHint, submit, feedbackStatus);
    details.append(summary, form, feedbackSection);
    const ballot = node("div", undefined, "sf-poll-ballot");
    const actions = node("div", undefined, "sf-poll-actions");
    actions.append(voteButton);
    if (skipButton) actions.append(skipButton);
    ballot.append(choices, satisfactionLabel, actions, voteStatus);
    panel.append(ballot, stats, details);
    stats.append(node("strong", "Đang tải thống kê bình chọn…"));
    feedbackList.append(node("li", "Đang tải góp ý…"));
    if (publicSection) {
      root.append(panel);
    } else {
      overlay.append(panel);
      document.body.append(overlay);
    }
    const openDialog = () => {
      if (publicSection || !panel.isConnected) return;
      if (panel.parentElement !== overlay) overlay.append(panel);
      panel.classList.remove("sf-collapsed");
      collapseButton.textContent = "Để sau";
      collapseButton.setAttribute("aria-expanded", "true");
      skipButton.textContent = "Để sau";
      document.body.classList.add("sf-poll-open");
      window.requestAnimationFrame(() => panel.focus({ preventScroll: true }));
    };
    const deferDialog = () => {
      if (publicSection) return;
      if (panel.parentElement === overlay && anchor.isConnected) anchor.after(panel);
      panel.classList.add("sf-collapsed");
      collapseButton.textContent = "Mở đánh giá";
      collapseButton.setAttribute("aria-expanded", "false");
      skipButton.textContent = "Để sau";
      document.body.classList.remove("sf-poll-open");
      if (overlay.isConnected) overlay.remove();
      collapseButton.focus({ preventScroll: true });
    };
    const toggleDialog = () => {
      if (panel.parentElement === overlay) deferDialog();
      else openDialog();
    };
    overlay?.addEventListener("click", (event) => {
      if (event.target === overlay) deferDialog();
    });
    if (!publicSection) {
      panel.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          deferDialog();
          return;
        }
        if (event.key === "Tab") {
          const focusable = [...panel.querySelectorAll("button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), summary")]
            .filter((element) => element.getClientRects().length > 0);
          const first = focusable[0];
          const last = focusable[focusable.length - 1];
          if (!first || !last) {
            event.preventDefault();
          } else if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
          }
        }
      });
    }
    collapseButton?.addEventListener("click", toggleDialog);
    skipButton?.addEventListener("click", deferDialog);
    voteButton.addEventListener("click", async () => {
      if (!user) {
        showNotice("Đăng nhập bằng email hoặc Google để lưu bình chọn nhé.", false, voteStatus);
        await app?.loginWithEmail?.();
        return;
      }
      const selected = [...choices.querySelectorAll("input:checked")].map((input) => input.value);
      if (!selected.length) {
        showNotice("Chọn ít nhất một điểm bạn yêu thích nhé.", true, voteStatus);
        return;
      }
      const rating = Number(satisfaction.value);
      if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        showNotice("Chọn mức độ hài lòng chung để gửi bình chọn nhé.", true, voteStatus);
        satisfaction.focus();
        return;
      }
      voteButton.disabled = true;
      try {
        let savedLocally = false;
        const voteId = createPollVoteId();
        try {
          const result = await api("poll-vote", {
            lessonId,
            choices: selected,
            satisfaction: rating,
            voteId
          }, true);
          if (!result?.ok) throw new Error("Máy chủ chưa xác nhận đã nhận bình chọn.");
          savedLocally = false;
        } catch (error) {
          if (!isBackendUnavailable(error)) throw error;
          console.error("Không gửi được bình chọn lên máy chủ; sẽ lưu trên thiết bị này:", error);
          savedLocally = true;
          saveLocalPollVote(lessonId, selected, rating, voteId);
        }
        voteButton.disabled = false;
        await renderPollStats(stats, lessonId, null, !savedLocally);
        showNotice(savedLocally
          ? "Bình chọn đang ở hàng đợi thiết bị này; máy chủ chưa xác nhận nhận dữ liệu. Bình chọn sẽ tự đồng bộ lại khi backend hoạt động."
          : "Cảm ơn bạn đã bình chọn nhiều điểm cùng một lượt. Máy chủ đã xác nhận bình chọn.", false, voteStatus);
      } catch (error) {
        console.error("Không ghi được bình chọn:", error);
        showNotice(error.message, true, voteStatus);
        voteButton.disabled = false;
      }
    });
    submit.addEventListener("click", async () => {
      submit.disabled = true;
      try {
        await submitFeedback(textarea, feedbackStatus, feedbackList);
      } finally {
        submit.disabled = false;
      }
    });
    if (!publicSection) {
      if (revealWhenReady) openDialog();
      else deferDialog();
    }
    setupPollStatsRealtime(stats, lessonId);
    void syncPendingLocalPollVote(lessonId, stats);
    updatePollLoginStates();
    await loadFeedback(feedbackList);
  }

  function normalizePollId(value) {
    return String(value || "")
      .toLocaleLowerCase("vi")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 90) || "general";
  }

  function createPollVoteId() {
    return globalThis.crypto?.randomUUID?.()
      || "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (character) => {
        const random = Math.floor(Math.random() * 16);
        return (character === "x" ? random : (random & 0x3) | 0x8).toString(16);
      });
  }

  function saveLocalPollVote(lessonId, choices, satisfaction, voteId) {
    const all = readLocal(LOCAL_POLLS_KEY, {});
    const poll = all[lessonId] || { votes: 0, options: {}, satisfaction: 0, satisfactionCounts: {}, pendingVotes: [] };
    poll.votes += 1;
    poll.satisfaction += satisfaction;
    poll.satisfactionCounts = poll.satisfactionCounts || {};
    poll.satisfactionCounts[satisfaction] = (Number(poll.satisfactionCounts[satisfaction]) || 0) + 1;
    choices.forEach((key) => { poll.options[key] = (poll.options[key] || 0) + 1; });
    poll.voted = true;
    poll.pendingVotes = Array.isArray(poll.pendingVotes) ? poll.pendingVotes : [];
    poll.pendingVotes.push({ voteId, choices, satisfaction });
    all[lessonId] = poll;
    if (!writeLocal(LOCAL_POLLS_KEY, all)) {
      throw new Error("Không lưu được bình chọn trên thiết bị. Hãy kiểm tra dung lượng trình duyệt rồi thử lại.");
    }
  }

  async function syncPendingLocalPollVote(lessonId, container) {
    if (!user) return;
    if (pollVoteSyncs.has(lessonId)) return;
    const lastAttempt = pollVoteSyncLastAttempt.get(lessonId) || 0;
    if (Date.now() - lastAttempt < POLL_SYNC_RETRY_INTERVAL_MS) return;
    const all = readLocal(LOCAL_POLLS_KEY, {});
    const local = all[lessonId];
    if (!local?.voted) return;
    let pendingVotes = Array.isArray(local.pendingVotes) ? local.pendingVotes : [];
    if (!pendingVotes.length && local.pendingVote) pendingVotes = [local.pendingVote];
    if (!pendingVotes.length) return;
    pendingVotes = pendingVotes.map((pending) => ({
      ...pending,
      voteId: pending.voteId || createPollVoteId()
    }));
    local.pendingVotes = pendingVotes;
    delete local.pendingVote;
    all[lessonId] = local;
    if (!writeLocal(LOCAL_POLLS_KEY, all)) {
      console.error("Không thể cập nhật hàng đợi bình chọn trên thiết bị.");
      return;
    }
    pollVoteSyncLastAttempt.set(lessonId, Date.now());
    pollVoteSyncs.add(lessonId);
    try {
      let syncedVotes = 0;
      for (const pending of pendingVotes) {
        if (syncedVotes >= MAX_POLL_SYNC_BATCH) break;
        if (!pending?.choices?.length || !Number.isInteger(Number(pending.satisfaction))) continue;
        const syncResult = pocketbaseEnabled
          ? await getPocketBase()?.createPollVote(auth?.currentUser, {
            lessonId,
            voteId: pending.voteId,
            choices: pending.choices,
            satisfaction: Number(pending.satisfaction)
          })
          : await api("poll-vote", {
            lessonId,
            voteId: pending.voteId,
            choices: pending.choices,
            satisfaction: Number(pending.satisfaction)
          }, true);
        if (syncResult.syncPending) return;
        syncedVotes += 1;
        const latest = readLocal(LOCAL_POLLS_KEY, {});
        const current = latest[lessonId];
        if (!current) continue;
        const remaining = (Array.isArray(current.pendingVotes) ? current.pendingVotes : [])
          .filter((entry) => entry.voteId !== pending.voteId);
        if (!remaining.length) {
          delete latest[lessonId];
        } else {
          const refreshed = {
            ...current,
            votes: 0,
            options: {},
            satisfaction: 0,
            satisfactionCounts: {},
            pendingVotes: remaining
          };
          remaining.forEach((entry) => {
            const rating = Number(entry.satisfaction);
            if (!Array.isArray(entry.choices) || !Number.isInteger(rating) || rating < 1 || rating > 5) return;
            refreshed.votes += 1;
            refreshed.satisfaction += rating;
            refreshed.satisfactionCounts[rating] = (Number(refreshed.satisfactionCounts[rating]) || 0) + 1;
            entry.choices.forEach((key) => {
              refreshed.options[key] = (Number(refreshed.options[key]) || 0) + 1;
            });
          });
          latest[lessonId] = refreshed;
        }
        if (!writeLocal(LOCAL_POLLS_KEY, latest)) {
          console.error("Không thể xóa bình chọn đã đồng bộ khỏi hàng đợi trên thiết bị.");
          return;
        }
      }
    } catch (error) {
      console.warn("Chưa đồng bộ được bình chọn đã lưu trên thiết bị:", error.message);
      return;
    } finally {
      pollVoteSyncs.delete(lessonId);
    }
    void renderPollStats(container, lessonId, null, false);
  }

  function isBackendUnavailable(error) {
    return error.status === 404 || error.status >= 500
      || error.message.includes("chưa được cấu hình")
      || error.message.includes("Không kết nối được");
  }

  async function renderPollStats(container, lessonId, liveStats = null, allowApi = true) {
    if (!container?.isConnected) return;
    const renderSequence = Number(container.dataset.renderSequence || 0) + 1;
    container.dataset.renderSequence = String(renderSequence);
    const statsCacheKey = `studymap-poll-stats-cache-v1:${lessonId}`;
    const cachedStats = readLocal(statsCacheKey, null);
    const hasCachedSharedStats = Boolean(cachedStats && typeof cachedStats === "object");
    let stats = cachedStats && typeof cachedStats === "object"
      ? cachedStats
      : { votes: 0, satisfaction: 0, options: {} };
    let remoteAvailable = Boolean(liveStats);
    if (liveStats) {
      stats = liveStats;
      writeLocal(statsCacheKey, stats);
    } else if (allowApi) {
      try {
        const apiStats = await api("poll-stats", { lessonId }, true);
        if (apiStats && typeof apiStats === "object") stats = apiStats;
        writeLocal(statsCacheKey, stats);
        remoteAvailable = true;
        pollStatsWarnings.delete(lessonId);
      } catch (error) {
        remoteAvailable = false;
        if (!pollStatsWarnings.has(lessonId)) {
          console.warn("Không tải được thống kê bình chọn công khai:", error.message);
          pollStatsWarnings.add(lessonId);
        }
      }
    }
    if (!container.isConnected || Number(container.dataset.renderSequence) !== renderSequence) return;
    const local = readLocal(LOCAL_POLLS_KEY, {})[lessonId] || { votes: 0, options: {}, satisfaction: 0, satisfactionCounts: {} };
    const sharedStatsLabel = lessonId === "general" ? "Thống kê chung StudyMap" : "Thống kê chung";
    const pendingVotes = Array.isArray(local.pendingVotes)
      ? local.pendingVotes.length
      : local.pendingVote ? 1 : Math.max(0, Number(local.votes) || 0);
    const statsLabel = remoteAvailable
      ? sharedStatsLabel
      : hasCachedSharedStats
        ? `${sharedStatsLabel} · dữ liệu đồng bộ gần nhất`
        : "Chưa kết nối được thống kê chung";
    container.replaceChildren(node("strong", `${statsLabel} · ${stats.votes || 0} lượt bình chọn`));
    const satisfactionCounts = stats.satisfactionCounts || {};
    const ratedVotes = [1, 2, 3, 4, 5].reduce((total, rating) => total + (Number(satisfactionCounts[rating]) || 0), 0);
    const satisfactionHeading = node("div", undefined, "sf-satisfaction-summary");
    satisfactionHeading.append(
      node("strong", "Mức độ hài lòng"),
      node("span", stats.votes
          ? `Trung bình ${Number(stats.satisfaction) || 0}/5 · ${ratedVotes} lượt đánh giá`
          : "Chưa có lượt đánh giá")
    );
    container.append(satisfactionHeading);
    const ratingLabels = {
        1: "Chưa hài lòng",
        2: "Tạm ổn",
        3: "Bình thường",
        4: "Hài lòng",
        5: "Rất hài lòng"
    };
    [5, 4, 3, 2, 1].forEach((rating) => {
        const count = Number(satisfactionCounts[rating]) || 0;
        const percent = ratedVotes ? Math.round(count / ratedVotes * 100) : 0;
        const row = node("div", undefined, `sf-poll-row sf-rating-row sf-rating-${rating}`);
        const heading = node("div", undefined, "sf-poll-row-head");
        heading.append(node("span", `${"★".repeat(rating)}${"☆".repeat(5 - rating)} · ${ratingLabels[rating]}`),
          node("strong", `${percent}% · ${count} lượt`));
        const bar = node("div", undefined, "sf-poll-bar");
        bar.setAttribute("role", "progressbar");
        bar.setAttribute("aria-label", `${ratingLabels[rating]}: ${percent}%`);
        bar.setAttribute("aria-valuemin", "0");
        bar.setAttribute("aria-valuemax", "100");
        bar.setAttribute("aria-valuenow", String(percent));
        const fill = node("i");
        fill.style.width = `${percent}%`;
        bar.append(fill);
        row.append(heading, bar);
        container.append(row);
    });
    if (ratedVotes < (Number(stats.votes) || 0)) {
      container.append(node("small", `${Number(stats.votes) - ratedVotes} lượt cũ chưa có dữ liệu phân loại mức hài lòng.`));
    }
    Object.entries(OPTION_LABELS).forEach(([key, label]) => {
        const count = Number(stats.options?.[key]) || 0;
        const percent = stats.votes ? Math.round(count / stats.votes * 100) : 0;
        const row = node("div", undefined, "sf-poll-row");
        const heading = node("div", undefined, "sf-poll-row-head");
        heading.append(node("span", label), node("strong", `${percent}% · ${count} lượt`));
        const bar = node("div", undefined, "sf-poll-bar");
        bar.setAttribute("role", "progressbar");
        bar.setAttribute("aria-label", `${label}: ${percent}%`);
        bar.setAttribute("aria-valuemin", "0");
        bar.setAttribute("aria-valuemax", "100");
        bar.setAttribute("aria-valuenow", String(percent));
        const fill = node("i");
        fill.style.width = `${percent}%`;
        bar.append(fill);
        row.append(heading, bar);
        container.append(row);
    });
    if (pendingVotes) {
      container.append(node("small", `${pendingVotes} lượt bình chọn đang chờ đồng bộ trên thiết bị này; chưa được tính vào thống kê chung.`));
    }
    container.append(node("small", stats.votes
        ? "Có thể chọn nhiều phương án nên tổng tỷ lệ phần yêu thích không nhất thiết bằng 100%."
        : remoteAvailable
          ? "Chưa có lượt bình chọn. Các tỷ lệ hiện là 0% và sẽ được tính lại sau mỗi lượt mới."
        : "Chưa tải được số liệu chung. Thống kê sẽ tự thử kết nối lại khi máy chủ sẵn sàng."));
    const subscription = pollStatsSubscriptions.get(lessonId);
    if (subscription && (liveStats !== null || remoteAvailable)) subscription.stats = stats;
  }

  function setupPollStatsRealtime(container, lessonId) {
    if (!container?.isConnected || !lessonId) return;
    let subscription = pollStatsSubscriptions.get(lessonId);
    if (subscription) {
      if (!subscription.failed) {
        subscription.containers.add(container);
        if (subscription.stats) void renderPollStats(container, lessonId, subscription.stats);
        return;
      }
      subscription.unsubscribers.forEach((unsubscribe) => unsubscribe());
      pollStatsSubscriptions.delete(lessonId);
    }

    const supabase = getSupabaseClient();
    subscription = {
      containers: new Set([container]),
      stats: null,
      failed: false,
      baseLoaded: true,
      compactionComplete: true,
      compactionInFlight: false,
      unsubscribers: []
    };
    pollStatsSubscriptions.set(lessonId, subscription);
    const refresh = () => {
      for (const target of subscription.containers) {
        if (target.isConnected) void renderPollStats(target, lessonId);
        else subscription.containers.delete(target);
      }
    };
    if (supabase) {
      const channel = supabase.channel(`poll-stats:${lessonId}`)
        .on("postgres_changes", {
          event: "*",
          schema: "public",
          table: "study_poll_stats",
          filter: `lesson_id=eq.${lessonId}`
        }, refresh)
        .subscribe((status) => {
          if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
            console.warn("Supabase realtime bình chọn bị gián đoạn; đang dùng kiểm tra dự phòng.");
          }
        });
      subscription.unsubscribers.push(() => { void supabase.removeChannel(channel); });
    } else {
      console.warn("Supabase realtime chưa sẵn sàng; sẽ cập nhật thống kê qua API định kỳ.");
    }
    const refreshTimer = setInterval(() => {
      if (document.visibilityState === "visible") refresh();
    }, supabase ? 30_000 : 10_000);
    subscription.unsubscribers.push(() => clearInterval(refreshTimer));
    refresh();
  }

  function refreshVisiblePolls() {
    if (document.visibilityState !== "visible") {
      for (const [lessonId, subscription] of pollStatsSubscriptions) {
        subscription.unsubscribers.forEach((unsubscribe) => unsubscribe());
        pollStatsSubscriptions.delete(lessonId);
      }
      return;
    }
    const activeLessonIds = new Set();
    document.querySelectorAll(".sf-poll[data-lesson-id]").forEach((panel) => {
      if (panel.closest(".an")) return;
      const stats = panel.querySelector(".sf-poll-results");
      if (stats) {
        activeLessonIds.add(panel.dataset.lessonId);
        const subscription = pollStatsSubscriptions.get(panel.dataset.lessonId);
        if (subscription && !subscription.failed) {
          subscription.containers.add(stats);
          if (subscription.stats) void renderPollStats(stats, panel.dataset.lessonId, subscription.stats);
          else if (!subscription.compactionComplete && !subscription.compactionInFlight) {
            subscription.compactionInFlight = true;
            void renderPollStats(stats, panel.dataset.lessonId).finally(() => {
              subscription.compactionInFlight = false;
            });
          }
        } else {
          setupPollStatsRealtime(stats, panel.dataset.lessonId);
        }
      }
    });
    for (const [lessonId, subscription] of pollStatsSubscriptions) {
      for (const target of subscription.containers) {
        if (!target.isConnected) subscription.containers.delete(target);
      }
      if (!activeLessonIds.has(lessonId) || !subscription.containers.size) {
        subscription.unsubscribers.forEach((unsubscribe) => unsubscribe());
        pollStatsSubscriptions.delete(lessonId);
      }
    }
  }

  function normalizeWords(text) {
    return text.toLocaleLowerCase("vi")
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim()
      .split(/\s+/)
      .filter(Boolean);
  }

  function hasInappropriateLanguage(text) {
    const words = normalizeWords(text);
    const transliterated = text.toLocaleLowerCase("vi")
      .normalize("NFC")
      .replace(/(^|[^\p{L}\p{N}])đeo(?=$|[^\p{L}\p{N}])/gu, "$1wearsafe")
      .normalize("NFD")
      .replace(/\p{M}/gu, "")
      .replace(/đ/g, "d")
      .replace(/[@4]/g, "a")
      .replace(/0/g, "o")
      .replace(/[1!|]/g, "i")
      .replace(/3/g, "e")
      .replace(/5/g, "s")
      .replace(/\$/g, "s")
      .replace(/7/g, "t")
      .replace(/8/g, "b");
    const compactWords = transliterated.split(/\s+/)
      .map((word) => word.replace(/[^a-z0-9]+/g, ""))
      .filter(Boolean);
    const folded = transliterated.replace(/[^a-z0-9]+/g, "");
    const foldedWords = words.map((word) => word.toLocaleLowerCase("vi")
      .normalize("NFD")
      .replace(/\p{M}/gu, "")
      .replace(/đ/g, "d"));
    const blockedTerms = [...FEEDBACK_BLOCKLIST, ...FEEDBACK_BLOCKED_PHRASES]
      .filter((term) => term !== "đĩ")
      .map((term) => term.toLocaleLowerCase("vi")
        .normalize("NFD")
        .replace(/\p{M}/gu, "")
        .replace(/đ/g, "d")
        .replace(/[@4]/g, "a")
        .replace(/0/g, "o")
        .replace(/[1!|]/g, "i")
        .replace(/3/g, "e")
        .replace(/[5$]/g, "s")
        .replace(/7/g, "t")
        .replace(/8/g, "b"))
      .filter((term) => !AMBIGUOUS_FEEDBACK_TERMS.has(term));
    const obscuredTerm = blockedTerms.some((term) => {
      const pattern = [...term]
        .map((character) => `${character}+`)
        .join("[^a-z0-9]*");
      return new RegExp(`(^|[^a-z0-9])${pattern}(?=$|[^a-z0-9])`).test(transliterated);
    });
    const ambiguousObfuscation = hasObfuscatedAmbiguousFeedbackTerm(text, transliterated);
    return words.some((word, index) => ACCENTED_FEEDBACK_TERMS.has(word)
      || (FEEDBACK_BLOCKLIST.has(word)
        && (!AMBIGUOUS_FEEDBACK_TERMS.has(foldedWords[index])
          || (words.length === 1 && word === foldedWords[index]))))
      || compactWords.some((word) => FEEDBACK_BLOCKLIST.has(word)
        && !AMBIGUOUS_FEEDBACK_TERMS.has(word))
      || FEEDBACK_BLOCKED_PHRASES.some((phrase) => folded.includes(phrase))
      || obscuredTerm
      || ambiguousObfuscation;
  }

  function hasObfuscatedAmbiguousFeedbackTerm(text, transliterated) {
    const rawTokens = text.toLocaleLowerCase("vi")
      .normalize("NFC")
      .match(/[\p{L}\p{M}\p{N}@!|$]+/gu) || [];
    for (const token of rawTokens) {
      const compact = token.toLocaleLowerCase("vi")
        .normalize("NFC")
        .replace(/(^|[^\p{L}\p{N}])đeo(?=$|[^\p{L}\p{N}])/gu, "$1wearsafe")
        .normalize("NFD")
        .replace(/\p{M}/gu, "")
        .replace(/đ/g, "d")
        .replace(/[@4]/g, "a")
        .replace(/0/g, "o")
        .replace(/[1!|]/g, "i")
        .replace(/3/g, "e")
        .replace(/[5$]/g, "s")
        .replace(/7/g, "t")
        .replace(/8/g, "b")
        .replace(/[^a-z0-9]+/g, "");
      const repeatedCollapsed = compact.replace(/(.)\1+/g, "$1");
      if ((/[@!|$0-9]/.test(token) && AMBIGUOUS_FEEDBACK_TERMS.has(compact))
        || (compact !== repeatedCollapsed && AMBIGUOUS_FEEDBACK_TERMS.has(repeatedCollapsed))) {
        return true;
      }
    }

    return [...AMBIGUOUS_FEEDBACK_TERMS].some((term) => {
      const punctuationObfuscation = [...term]
        .map((character) => `${character}+`)
        .join("[^a-z0-9\\s]+");
      return new RegExp(`(^|[^a-z0-9])${punctuationObfuscation}(?=$|[^a-z0-9])`).test(transliterated);
    });
  }

  function hasInappropriateDisplayName(text) {
    const normalized = text.toLocaleLowerCase("vi")
      .normalize("NFD")
      .replace(/\p{M}/gu, "")
      .replace(/đ/g, "d")
      .replace(/0/g, "o");
    const containsInsultName = new RegExp(
      "(^|[^a-z0-9])c[^a-z0-9]*h[^a-z0-9]*o(?=$|[^a-z0-9])"
    ).test(normalized);
    return hasInappropriateLanguage(text) || containsInsultName;
  }

  function isCivilFeedback(value) {
    return !hasInappropriateLanguage(value);
  }

  async function submitFeedback(textarea, status, list) {
    if (!user) {
      showNotice("Đăng nhập bằng email hoặc Google để gửi góp ý công khai nhé.", false, status);
      await app?.loginWithEmail?.();
      return;
    }
    const text = textarea.value.trim();
    if (!text) {
      showNotice("Góp ý không được để trống nhé.", true, status);
      return;
    }
    if (hasInappropriateLanguage(text)) {
      showNotice("Góp ý chưa phù hợp, bạn hãy dùng lời lẽ văn minh và tích cực hơn nhé", false, status);
      return;
    }
    const feedbackId = createPollVoteId();
    try {
      const currentUser = auth?.currentUser;
      if (!currentUser || currentUser.uid !== user.uid) {
        throw new Error("Phiên đăng nhập chưa sẵn sàng. Hãy đăng nhập lại rồi gửi góp ý.");
      }
      const result = pocketbaseEnabled
        ? await getPocketBase()?.createFeedback(currentUser, { text, feedbackId })
        : await api("feedback-submit", { text, feedbackId });
      if (result.syncPending) {
        saveLocalFeedback(text, feedbackId);
        textarea.value = "";
        await loadFeedback(list);
        showNotice("Góp ý đã được lưu dự phòng; sẽ đồng bộ lên máy chủ khi dịch vụ hoạt động lại.", true, status);
        return;
      }
      textarea.value = "";
      showNotice(user ? "Cảm ơn bạn! Góp ý đã được gửi." : "Đã lưu góp ý trên trình duyệt này. Đăng nhập để đồng bộ.", false, status);
      await loadFeedback(list);
    } catch (error) {
      if (error.status === 422) {
        showNotice("Góp ý chưa phù hợp, bạn hãy dùng lời lẽ văn minh và tích cực hơn nhé", false, status);
        return;
      }
      if (error.status === 503) {
        try {
          saveLocalFeedback(text, feedbackId);
          textarea.value = "";
          await loadFeedback(list);
          showNotice("Máy chủ tạm vượt giới hạn; góp ý đã lưu trên thiết bị và sẽ tự đồng bộ lại.", true, status);
          return;
        } catch (saveError) {
          console.error(saveError);
        }
      }
      if (isBackendUnavailable(error)) {
        try {
          saveLocalFeedback(text, feedbackId);
          textarea.value = "";
          await loadFeedback(list);
          showNotice("Góp ý đã lưu trên thiết bị và sẽ hiển thị trong danh sách; máy chủ chưa gửi được dữ liệu realtime.", true, status);
          return;
        } catch (saveError) {
          console.error(saveError);
        }
      }
      console.error("Không gửi được góp ý:", error);
      showNotice(error.message, true, status);
    }
  }

  function saveLocalFeedback(text, feedbackId = createPollVoteId()) {
    const comments = readLocal(LOCAL_FEEDBACK_KEY, []);
    const item = {
      feedbackId,
      text,
      displayName: profile?.displayName || localProfile().displayName,
      createdAt: new Date().toISOString()
    };
    comments.unshift(item);
    if (!writeLocal(LOCAL_FEEDBACK_KEY, comments.slice(0, 20))) {
      throw new Error("Không lưu được góp ý trên thiết bị. Hãy kiểm tra dung lượng trình duyệt rồi thử lại.");
    }
    const pending = readLocal(LOCAL_PENDING_FEEDBACK_KEY, []);
    writeLocal(LOCAL_PENDING_FEEDBACK_KEY, [...pending, item].slice(-100));
  }

  async function syncPendingLocalFeedback() {
    if (!user) return;
    if (Date.now() - feedbackSyncLastAttempt < POLL_SYNC_RETRY_INTERVAL_MS) return;
    const pending = readLocal(LOCAL_PENDING_FEEDBACK_KEY, []);
    if (!Array.isArray(pending) || !pending.length) return;
    feedbackSyncLastAttempt = Date.now();
    for (const item of pending.slice(0, MAX_FEEDBACK_SYNC_BATCH)) {
      try {
        if (!item.feedbackId) {
          item.feedbackId = createPollVoteId();
          writeLocal(LOCAL_PENDING_FEEDBACK_KEY, pending);
        }
        const result = pocketbaseEnabled
          ? await getPocketBase()?.createFeedback(auth?.currentUser, { text: item.text, feedbackId: item.feedbackId })
          : await api("feedback-submit", { text: item.text, feedbackId: item.feedbackId });
        if (result.syncPending) return;
        const latest = readLocal(LOCAL_PENDING_FEEDBACK_KEY, []);
        writeLocal(LOCAL_PENDING_FEEDBACK_KEY, latest.filter((entry) => entry !== item
          && entry.feedbackId !== item.feedbackId
          && !(entry.text === item.text && entry.createdAt === item.createdAt)));
      } catch (error) {
        if (isBackendUnavailable(error)) return;
        if ([422, 401, 403].includes(error.status)) {
          const latest = readLocal(LOCAL_PENDING_FEEDBACK_KEY, []);
          writeLocal(LOCAL_PENDING_FEEDBACK_KEY, latest.filter((entry) => !(entry.text === item.text
            && entry.createdAt === item.createdAt)));
          continue;
        }
        return;
      }
    }
  }

  function renderFeedbackList(list, items, warning = "") {
    items = items
      .filter((item) => item && typeof item.text === "string"
        && isCivilFeedback(item.text)
        && !hasInappropriateDisplayName(item.displayName || "Học sinh StudyMap"))
      .sort((left, right) => (Date.parse(right.createdAt) || 0) - (Date.parse(left.createdAt) || 0))
      .slice(0, 100);
    list.replaceChildren();
    const count = list.closest(".sf-feedback-section")?.querySelector(".sf-feedback-count");
    if (count) count.textContent = `${items.length} góp ý`;
    if (!items.length) {
      list.append(node("li", warning || "Chưa có góp ý. Ý kiến văn minh của bạn luôn được trân trọng."));
      return;
    }
    items.forEach((item) => {
      const comment = node("li");
      const meta = node("div", undefined, "sf-feedback-meta");
      meta.append(node("strong", item.displayName || "Học sinh StudyMap"));
      const createdAt = Date.parse(item.createdAt);
      if (Number.isFinite(createdAt)) {
        meta.append(node("time", new Date(createdAt).toLocaleDateString("vi-VN", {
          day: "numeric",
          month: "short",
          year: "numeric"
        })));
      }
      comment.append(meta, node("span", item.text));
      list.append(comment);
    });
    if (warning) list.append(node("li", warning, "sf-empty"));
  }

  async function refreshPublicFeedback() {
    if (feedbackRefreshInFlight) {
      feedbackRefreshRequested = true;
      return;
    }
    feedbackRefreshInFlight = true;
    try {
      const result = await api("feedback-list", {}, true);
      const publicItems = (Array.isArray(result.feedback) ? result.feedback : []).filter((item, index, items) =>
        items.findIndex((entry) => entry.text === item.text
          && (entry.displayName || "") === (item.displayName || "")) === index);
      writeLocal(LOCAL_PUBLIC_FEEDBACK_CACHE_KEY, publicItems);
      publicFeedbackSnapshot = publicItems;
      publicFeedbackWarning = publicItems.length ? "" : "Chưa có góp ý công khai.";
    } catch (error) {
      console.error("Không tải được góp ý công khai qua máy chủ:", error);
      const cached = readLocal(LOCAL_PUBLIC_FEEDBACK_CACHE_KEY, []);
      publicFeedbackSnapshot = Array.isArray(cached) ? cached : [];
      publicFeedbackWarning = publicFeedbackSnapshot.length
        ? "Đang hiển thị góp ý đã lưu gần nhất; chưa kết nối được máy chủ."
        : `Không thể tải góp ý công khai: ${error.message}`;
    } finally {
      feedbackRefreshInFlight = false;
      const stored = readLocal(LOCAL_FEEDBACK_KEY, []);
      const localItems = Array.isArray(stored) ? stored : [];
      const merged = [...(publicFeedbackSnapshot || []), ...localItems]
        .filter((item) => item && typeof item.text === "string" && isCivilFeedback(item.text))
        .filter((item, index, items) => items.findIndex((entry) => entry.text === item.text
          && (entry.displayName || "") === (item.displayName || "")) === index)
        .sort((left, right) => (Date.parse(right.createdAt) || 0) - (Date.parse(left.createdAt) || 0))
        .slice(0, 100);
      document.querySelectorAll(".sf-feedback-list").forEach((feedbackList) => {
        renderFeedbackList(feedbackList, merged, publicFeedbackWarning);
      });
      if (feedbackRefreshRequested) {
        feedbackRefreshRequested = false;
        window.setTimeout(() => { void refreshPublicFeedback(); }, 0);
      }
    }
  }

  function loadFeedback(list) {
    const stored = readLocal(LOCAL_FEEDBACK_KEY, []);
    const localItems = Array.isArray(stored) ? stored : [];
    const cached = readLocal(LOCAL_PUBLIC_FEEDBACK_CACHE_KEY, []);
    renderFeedbackList(list, [
      ...(Array.isArray(cached) ? cached : []),
      ...localItems
    ], "Đang kết nối góp ý công khai…");

    if (!feedbackUnsubscribe) {
      const unsubscribeListeners = [];
      const supabase = getSupabaseClient();
      if (supabase) {
        const channel = supabase.channel("public-feedback")
          .on("postgres_changes", {
            event: "*",
            schema: "public",
            table: "study_feedback"
          }, () => { void refreshPublicFeedback(); })
          .subscribe((status) => {
            if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
              console.warn("Supabase realtime góp ý bị gián đoạn; sẽ kiểm tra định kỳ.");
            }
          });
        unsubscribeListeners.push(() => { void supabase.removeChannel(channel); });
      }
      feedbackUnsubscribe = () => unsubscribeListeners.forEach((unsubscribe) => unsubscribe());
      feedbackRefreshTimer = setInterval(() => {
        if (document.visibilityState === "visible") void refreshPublicFeedback();
      }, 15_000);
    }
    void refreshPublicFeedback();
  }

  function renderLocalFeedback() {
    document.querySelectorAll(".sf-feedback-list").forEach((list) => { void loadFeedback(list); });
  }

  function showHeartRecovery() {
    const modal = document.getElementById("sf-heart-modal");
    if (!modal) return;
    modal.classList.remove("an");
    modal.querySelector("#sf-close-heart-modal").focus();
  }

  function setupQuickNavigation() {
    const nav = document.querySelector(".home-quick-nav");
    if (nav) {
      const updateShineWidth = () => {
        nav.style.setProperty(
          "--home-quick-nav-content-width",
          `${Math.max(nav.clientWidth, nav.scrollWidth)}px`
        );
      };
      updateShineWidth();
      window.addEventListener("resize", updateShineWidth, { passive: true });
      if ("ResizeObserver" in window) {
        const navResizeObserver = new ResizeObserver(updateShineWidth);
        navResizeObserver.observe(nav);
        nav.querySelectorAll("a").forEach((link) => navResizeObserver.observe(link));
      }
    }

    const scrollToTarget = (target) => {
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      target.scrollIntoView({
        block: "start",
        behavior: reduceMotion ? "auto" : "smooth"
      });
    };
    document.addEventListener("click", (event) => {
      const link = event.target.closest('.home-quick-nav a[href^="#"]');
      if (!link) return;
      const target = document.getElementById(link.hash.slice(1));
      if (!target) return;
      event.preventDefault();
      window.history.pushState(null, "", link.hash);
      if (link.hash === "#binh-luan-gop-y") {
        target.open = true;
        target.classList.remove("sf-feedback-target-flash");
        void target.offsetWidth;
        target.classList.add("sf-feedback-target-flash");
        window.setTimeout(() => target.classList.remove("sf-feedback-target-flash"), 1900);
      }
      window.requestAnimationFrame(() => window.requestAnimationFrame(() => scrollToTarget(target)));
    });
    const initialTargetId = window.location.hash.slice(1);
    if (initialTargetId) {
      const target = document.getElementById(initialTargetId);
      if (target) window.requestAnimationFrame(() => {
        if (initialTargetId === "binh-luan-gop-y") {
          target.open = true;
          target.classList.remove("sf-feedback-target-flash");
          void target.offsetWidth;
          target.classList.add("sf-feedback-target-flash");
          window.setTimeout(() => target.classList.remove("sf-feedback-target-flash"), 1900);
        }
        window.requestAnimationFrame(() => scrollToTarget(target));
      });
    }
  }

  function createHeartModal() {
    if (document.getElementById("sf-heart-modal")) return;
    const modal = node("div", undefined, "sf-heart-modal an");
    modal.id = "sf-heart-modal";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-labelledby", "sf-heart-title");
    const card = node("section", undefined, "sf-heart-card");
    card.append(node("span", "❤️", "sf-heart-icon"));
    card.append(node("h2", "Mình tạm nghỉ một chút nhé", ""));
    card.querySelector("h2").id = "sf-heart-title";
    card.append(node("p", "Bạn đã dùng hết tim. Hoàn thành ít nhất 5 câu đúng trong một bài luyện tập để nhận lại 1 tim rồi tiếp tục ôn bài."));
    card.append(node("p", "Chọn một môn luyện tập phù hợp với bạn — không cần vội đâu."));
    const buttons = node("div", undefined, "sf-recovery-options");
    [["toan", "📐 Toán"], ["khtn", "🔬 KHTN"], ["anh", "🔤 Tiếng Anh"], ["tinhoc", "💻 Tin học"]].forEach(([subject, label]) => {
      const button = node("button", label, "nut-phu");
      button.type = "button";
      button.addEventListener("click", () => {
        const started = app?.startHeartRecovery?.(subject);
        if (started) modal.classList.add("an");
      });
      buttons.append(button);
    });
    const close = node("button", "Để sau", "nut-phu");
    close.id = "sf-close-heart-modal";
    close.type = "button";
    close.addEventListener("click", () => modal.classList.add("an"));
    card.append(buttons, close);
    modal.append(card);
    modal.addEventListener("click", (event) => {
      if (event.target === modal) modal.classList.add("an");
    });
    document.body.append(modal);
  }

  function watchLessonCompletion() {
    const root = document.querySelector("#danh-sach-dap-an");
    if (!root) return;
    const observer = new MutationObserver(() => {
      const quizComplete = root.querySelector(".ket-qua h3")?.textContent?.includes("Hoàn thành");
      if (!quizComplete) return;
      const title = document.getElementById("ten-mon")?.textContent || "Bài luyện tập";
      const grade = document.getElementById("khoi-hoc")?.value || "6";
      void createPoll(root, `quiz-${grade}-${title}`, title, null, true);
    });
    observer.observe(root, { childList: true, subtree: true, characterData: true });
  }

  function initialize(appApi) {
    if (initialized) return;
    initialized = true;
    app = appApi;
    auth = currentAuth();
    createHub();
    setupQuickNavigation();
    createHeartModal();
    window.addEventListener("studyMapResourcesChanged", (event) => {
      schedulePocketBaseResourceSync(event.detail);
    });
    window.addEventListener("studyMapPocketBaseReady", () => {
      if (!user) return;
      void enablePocketBase().then((enabled) => {
        if (enabled && user) void setupPocketBaseRealtime(user);
      });
    }, { once: true });
    const publicFeedbackRoot = document.querySelector("#trang-chu main.container");
    if (publicFeedbackRoot) {
      void createPoll(publicFeedbackRoot, "general", "StudyMap", null, false, true);
    }
    watchLessonCompletion();
    window.addEventListener("studyMapSupabaseReady", () => {
      if (!getSupabaseClient()) return;

      pollStatsSubscriptions.forEach((subscription) => {
        subscription.unsubscribers.forEach((unsubscribe) => unsubscribe());
      });
      pollStatsSubscriptions.clear();
      refreshVisiblePolls();

      leaderboardUnsubscribe?.();
      leaderboardUnsubscribe = null;
      leaderboardListenerKey = "";
      setupLeaderboardRealtime();

      feedbackUnsubscribe?.();
      feedbackUnsubscribe = null;
      clearInterval(feedbackRefreshTimer);
      renderLocalFeedback();
    }, { once: true });
    window.setInterval(refreshVisiblePolls, 5 * 60_000);
    window.setInterval(() => { void refreshPocketBaseMode(); }, 60_000);
    window.setInterval(() => {
      void syncPendingLocalFeedback();
      for (const [lessonId, subscription] of pollStatsSubscriptions) {
        for (const target of subscription.containers) {
          if (target.isConnected) void syncPendingLocalPollVote(lessonId, target);
        }
      }
    }, POLL_SYNC_RETRY_INTERVAL_MS);
    document.addEventListener("visibilitychange", () => {
      refreshVisiblePolls();
      if (document.visibilityState === "visible") {
        startAccountPolling();
        void refreshSyncedAccountData();
      }
    });
    document.addEventListener("change", (event) => {
      if (event.target.id === "sf-grade" && !user) app?.setGrade?.(event.target.value);
    });
    window.addEventListener("studyMapLessonCompleted", (event) => {
      const detail = event.detail || {};
      const root = document.getElementById("gt-noi-dung-phong");
      if (root && detail.lessonId) {
        const grade = detail.grade || document.getElementById("khoi-hoc")?.value || "6";
        const subject = detail.subject || document.getElementById("gt-mon")?.value || "general";
        const lessonPanel = root.querySelector(".gt-bai-hoc");
        const pollRoot = lessonPanel || root;
        const progressBar = lessonPanel?.querySelector(".gt-thanh-tien-do");
        void createPoll(
          pollRoot,
          `lesson-${grade}-${subject}-${detail.lessonId}`,
          detail.title || "Bài học",
          progressBar,
          true
        );
      }
    });
    // Lắng nghe thay đổi trạng thái đăng nhập Firebase (đăng nhập/đăng xuất)
    auth?.onAuthStateChanged((firebaseUser) => {
      if (firebaseUser && !firebaseUser.isAnonymous) {
        void setUser(firebaseUser);
      } else {
        stopPocketBaseRealtime();
        stopAccountPolling();
        pocketbaseEnabled = false;
        user = null;
        profile = null;
        profile = localProfile();
        renderProfile();
        void loadLeaderboard();
        void loadFarm();
        renderStats();
        renderShop();
      }
      void syncPendingLocalFeedback();
      for (const [lessonId, subscription] of pollStatsSubscriptions) {
        for (const target of subscription.containers) {
          if (target.isConnected) void syncPendingLocalPollVote(lessonId, target);
        }
      }
      updatePollLoginStates();
    });
  }

  function updatePollLoginStates() {
    document.querySelectorAll(".sf-poll").forEach((panel) => {
      const voteButton = panel.querySelector(".sf-poll-actions .nut-chinh");
      const hint = panel.querySelector(".sf-poll-hint");
      if (voteButton && !voteButton.classList.contains("an")) {
        voteButton.textContent = user ? "Gửi bình chọn" : "🔐 Đăng nhập để bình chọn";
      }
      if (hint && panel.classList.contains("sf-poll-public")) {
        hint.textContent = user
          ? "Cảm ơn bạn đã đăng nhập! Mỗi tài khoản được ghi nhận một lượt cho mỗi khảo sát."
          : "Đăng nhập Google miễn phí để lưu tiến độ, nhận quà hằng ngày +5 💎 và hồi 5 ❤️, đồng thời gửi bình chọn vào thống kê chung.";
      }
    });
  }

  window.studyMapFeatures = {
    initialize,
    setUser,
    claimReward,
    claimDailyLoginReward,
    purchaseLegacy,
    showHeartRecovery,
    gradeChanged,
    petChanged,
    farmAction,
    loadFarm,
    hasInappropriateLanguage
  };
  initialize(window.studyMapApp);
})();
