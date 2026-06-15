/* ==========================================================================
   가짜 배달 (Gajja Baedal) - 비즈니스 로직 & 상태 관리
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  // --- 상태 변수 ---
  let selectedCategory = null; // 대분류 카테고리 (치킨, 피자 등)
  let selectedFood = null;     // 상세 음식명 (예: 🧀 뿌링클 치킨)
  let cookingInterval = null;

  // --- 상세 메뉴 데이터셋 ---
  const detailMenuData = {
    "치킨": [
      { emoji: "🍗", name: "후라이드 치킨" },
      { emoji: "🍯", name: "양념 치킨" },
      { emoji: "🧀", name: "뿌링클 치킨" },
      { emoji: "🔥", name: "숯불 갈비 치킨" }
    ],
    "피자": [
      { emoji: "🍕", name: "콤비네이션 피자" },
      { emoji: "🥓", name: "페퍼로니 피자" },
      { emoji: "🍠", name: "고구마 피자" },
      { emoji: "🥔", name: "포테이토 피자" }
    ],
    "햄버거": [
      { emoji: "🧀", name: "치즈버거 세트" },
      { emoji: "🥓", name: "베이컨 토마토 디럭스 세트" },
      { emoji: "🍗", name: "싸이버거 세트" },
      { emoji: "🥩", name: "불고기버거 세트" }
    ],
    "떡볶이": [
      { emoji: "🌶️", name: "매콤 국물 떡볶이" },
      { emoji: "🥛", name: "로제 분모자 떡볶이" },
      { emoji: "🍲", name: "마라 엽기 떡볶이" },
      { emoji: "🥢", name: "추억의 짜장 떡볶이" }
    ],
    "짜장면": [
      { emoji: "🍜", name: "옛날 완두콩 짜장면" },
      { emoji: "🧅", name: "아삭아삭 간짜장" },
      { emoji: "🦐", name: "해물 쟁반짜장" },
      { emoji: "🌶️", name: "매콤 사천짜장" }
    ],
    "족발": [
      { emoji: "🍖", name: "야들야들 전통 족발" },
      { emoji: "🔥", name: "매콤달콤 불족발" },
      { emoji: "🧄", name: "알싸한 마늘 족발" },
      { emoji: "🥒", name: "시원한 냉채 족발" }
    ]
  };

  // --- DOM 요소 참조 ---
  const screens = {
    start: document.getElementById("screen-start"),
    select: document.getElementById("screen-select"),
    detailSelect: document.getElementById("screen-detail-select"),
    cooking: document.getElementById("screen-cooking"),
    delivery: document.getElementById("screen-delivery"),
    completed: document.getElementById("screen-completed"),
    keyMessage: document.getElementById("screen-key-message"),
  };

  // 버튼
  const btnStartOrder = document.getElementById("btn-start-order");
  const btnResetStats = document.getElementById("btn-reset-stats");
  const btnSelectBack = document.getElementById("btn-select-back");
  const btnDetailBack = document.getElementById("btn-detail-back");
  const btnSubmitOrder = document.getElementById("btn-submit-order");
  const btnRecordSavings = document.getElementById("btn-record-savings");

  // 대분류 음식 선택 카드
  const foodCards = document.querySelectorAll("#screen-select .food-card");

  // 상세 메뉴 그리드 및 정보
  const detailSectionTitle = document.getElementById("detail-section-title");
  const detailMenuGrid = document.getElementById("detail-menu-grid");

  // 조리/진행 화면 관련
  const orderNumberEl = document.getElementById("order-number");
  const cookingStatusMsgEl = document.getElementById("cooking-status-msg");
  const cookingProgressBar = document.getElementById("cooking-progress-bar");
  const progressPercentText = document.getElementById("progress-percent-text");
  
  const steps = {
    receipt: document.getElementById("step-receipt"),
    cooking: document.getElementById("step-cooking"),
    pack: document.getElementById("step-pack"),
  };

  // --- 화면 전환 함수 ---
  function showScreen(screenKey) {
    // 모든 화면 숨김
    Object.values(screens).forEach(screen => {
      screen.classList.remove("active");
    });
    // 지정한 화면 활성화
    if (screens[screenKey]) {
      screens[screenKey].classList.add("active");
      // 스크롤 탑 초기화
      screens[screenKey].scrollTop = 0;
    }
  }

  // --- 로컬 스토리지 통계 처리 ---
  const STATS_KEY = "gajja_baedal_stats";

  function getStats() {
    const rawData = localStorage.getItem(STATS_KEY);
    if (rawData) {
      try {
        return JSON.parse(rawData);
      } catch (e) {
        console.error("통계 데이터 파싱 에러:", e);
      }
    }
    return {
      savedMoney: 0,
      savedCalories: 0,
      savedOrders: 0
    };
  }

  function saveStats(stats) {
    localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  }

  function updateStatsUI() {
    const stats = getStats();
    document.getElementById("stat-money").textContent = stats.savedMoney.toLocaleString() + "원";
    document.getElementById("stat-calories").textContent = stats.savedCalories.toLocaleString() + "kcal";
    document.getElementById("stat-orders").textContent = stats.savedOrders.toLocaleString() + "회";
  }

  // 통계 초기화
  function resetStats() {
    if (confirm("정말 지금까지의 절약 기록을 모두 지우시겠습니까?")) {
      const initialStats = {
        savedMoney: 0,
        savedCalories: 0,
        savedOrders: 0
      };
      saveStats(initialStats);
      updateStatsUI();
    }
  }

  // --- 주문 로직 ---

  // 주문번호 생성 (예: #A38472)
  function generateOrderNumber() {
    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    const randomChar = alphabet[Math.floor(Math.random() * alphabet.length)];
    // 5자리 숫자 생성
    const randomDigits = Math.floor(10000 + Math.random() * 90000);
    return `#${randomChar}${randomDigits}`;
  }

  // 상세 메뉴 그리드 동적 생성
  function renderDetailMenus(category) {
    detailMenuGrid.innerHTML = "";
    const menus = detailMenuData[category];
    if (!menus) return;

    detailSectionTitle.textContent = `${category} 상세 메뉴`;

    menus.forEach(menu => {
      const card = document.createElement("div");
      card.className = "food-card";
      card.dataset.menuName = `${menu.emoji} ${menu.name}`;

      card.innerHTML = `
        <span class="food-emoji">${menu.emoji}</span>
        <span class="food-name">${menu.name}</span>
      `;

      card.addEventListener("click", () => {
        // 상세 메뉴 그리드 내의 다른 카드 선택 해제
        detailMenuGrid.querySelectorAll(".food-card").forEach(c => c.classList.remove("selected"));
        
        // 현재 상세 메뉴 카드 활성화
        card.classList.add("selected");
        selectedFood = card.dataset.menuName;

        // 주문하기 버튼 활성화
        btnSubmitOrder.classList.remove("btn-disabled");
        btnSubmitOrder.disabled = false;
      });

      detailMenuGrid.appendChild(card);
    });
  }

  // 대분류 카테고리 카드 클릭 시 처리
  foodCards.forEach(card => {
    card.addEventListener("click", () => {
      // 대분류 선택 해제 및 활성화
      foodCards.forEach(c => c.classList.remove("selected"));
      card.classList.add("selected");

      selectedCategory = card.dataset.food;
      
      // 상세 음식 선택 및 버튼 초기화
      selectedFood = null;
      btnSubmitOrder.classList.add("btn-disabled");
      btnSubmitOrder.disabled = true;

      // 상세 메뉴 렌더링 후 상세 메뉴 화면으로 전환
      renderDetailMenus(selectedCategory);
      showScreen("detailSelect");
    });
  });

  // 모든 음식 선택 상태 초기화
  function resetFoodSelection() {
    selectedCategory = null;
    selectedFood = null;
    foodCards.forEach(card => card.classList.remove("selected"));
    detailMenuGrid.innerHTML = "";
    btnSubmitOrder.classList.add("btn-disabled");
    btnSubmitOrder.disabled = true;
  }

  // --- 가짜 조리 타이머 시퀀스 (10초) ---
  function startCookingSequence() {
    // 주문번호 출력
    orderNumberEl.textContent = generateOrderNumber();
    
    // UI 초기화
    let progress = 0;
    cookingProgressBar.style.width = "0%";
    progressPercentText.textContent = "0";
    cookingStatusMsgEl.textContent = "주문이 접수되었습니다.";
    
    steps.receipt.classList.add("active");
    steps.cooking.classList.remove("active");
    steps.pack.classList.remove("active");

    const totalDuration = 10000; // 10초
    const intervalTime = 100; // 0.1초마다 갱신 (100번 진행)
    const increment = 100 / (totalDuration / intervalTime); // 1%씩 증가

    if (cookingInterval) clearInterval(cookingInterval);

    cookingInterval = setInterval(() => {
      progress += increment;
      if (progress > 100) progress = 100;

      // 진행도 업데이트
      cookingProgressBar.style.width = `${progress}%`;
      progressPercentText.textContent = Math.floor(progress);

      // 단계별 텍스트 및 상태 인디케이터 제어
      if (progress >= 30 && progress < 75) {
        cookingStatusMsgEl.textContent = `${selectedFood} 조리를 시작했습니다.`;
        steps.cooking.classList.add("active");
      } else if (progress >= 75 && progress < 100) {
        cookingStatusMsgEl.textContent = "음식을 정성껏 포장 중입니다.";
        steps.pack.classList.add("active");
      }

      // 조리 완료 시
      if (progress >= 100) {
        clearInterval(cookingInterval);
        
        // 0.5초 대기 후 배달중 화면으로 이동
        setTimeout(() => {
          startDeliverySequence();
        }, 500);
      }
    }, intervalTime);
  }

  // --- 가짜 배달 애니메이션 시퀀스 ---
  function startDeliverySequence() {
    showScreen("delivery");
    
    // 🛵 스쿠터 애니메이션을 확실히 재시작하기 위해 DOM 노드 복제 리셋
    const scooterContainer = document.querySelector(".scooter-container");
    const newScooter = scooterContainer.cloneNode(true);
    scooterContainer.parentNode.replaceChild(newScooter, scooterContainer);

    // CSS 애니메이션 시간이 4.5초이므로 4.5초 뒤 배달 완료로 화면 이동
    setTimeout(() => {
      startDeliveryCompletedSequence();
    }, 4500);
  }

  // --- 배달 완료 대기 시퀀스 (3초) ---
  function startDeliveryCompletedSequence() {
    showScreen("completed");

    // 3초 후 핵심 메시지(진짜 메세지) 공개 화면으로 이동
    setTimeout(() => {
      document.getElementById("key-message-food").textContent = selectedFood;
      showScreen("keyMessage");
    }, 3000);
  }

  // --- 오늘 절약 데이터 기록 ---
  function recordTodaySavings() {
    const stats = getStats();
    
    // 누적치 증가
    stats.savedMoney += 25000;      // 25,000원 절약
    stats.savedCalories += 1000;    // 1,000kcal 절약
    stats.savedOrders += 1;         // 참은 주문 1회 추가
    
    saveStats(stats);
    updateStatsUI();

    // 시작 화면으로 복귀
    showScreen("start");
    resetFoodSelection();
  }

  // --- 이벤트 바인딩 ---
  btnStartOrder.addEventListener("click", () => {
    resetFoodSelection();
    showScreen("select");
  });

  btnResetStats.addEventListener("click", resetStats);

  btnSelectBack.addEventListener("click", () => {
    showScreen("start");
  });

  btnDetailBack.addEventListener("click", () => {
    // 상세 선택에서 뒤로가기 시 대분류 메뉴판으로 돌아감
    showScreen("select");
  });

  btnSubmitOrder.addEventListener("click", () => {
    if (!selectedFood) return;
    showScreen("cooking");
    startCookingSequence();
  });

  btnRecordSavings.addEventListener("click", () => {
    recordTodaySavings();
  });

  // --- 초기화 로드 ---
  updateStatsUI();
});
