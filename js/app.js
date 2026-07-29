const SPREADSHEET_ID = "1g9UxWlob2BtZe7jp0GWa3mg-wiiuJ7TTPN4nY1A0V9Q";
const SHEET_NAME = "시트1";
const SHEETS_URL = `https://docs.google.com/spreadsheets/d/${SPREADSHEET_ID}/gviz/tq?tqx=out:json&sheet=${encodeURIComponent(SHEET_NAME)}`;
const PAGE_SIZE = 10;
const TRUNCATE_LENGTH = 120;

const searchInput = document.getElementById("search-input");
const searchOrb = document.querySelector(".search-orb");
const statusMessage = document.getElementById("status-message");
const promptTable = document.getElementById("prompt-table");
const promptTableBody = document.getElementById("prompt-table-body");
const promptCards = document.getElementById("prompt-cards");
const paginationEl = document.getElementById("pagination");
const modal = document.getElementById("modal");
const modalTitle = document.getElementById("modal-title");
const modalBody = document.getElementById("modal-body");
const modalCopyBtn = document.getElementById("modal-copy");
const toast = document.getElementById("toast");

let allPrompts = [];
let searchQuery = "";
let currentPage = 1;
let modalPromptText = "";
let toastTimer = null;

function debounce(fn, delay) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

function showToast(message) {
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.hidden = true;
  }, 2500);
}

function showStatus(html, isError = false) {
  statusMessage.innerHTML = html;
  statusMessage.classList.toggle("status-message--error", isError);
  statusMessage.hidden = false;
}

function hideStatus() {
  statusMessage.hidden = true;
  statusMessage.innerHTML = "";
}

function isLongPrompt(text) {
  return text.length > TRUNCATE_LENGTH || text.includes("\n");
}

function parseSheetResponse(text) {
  const jsonText = text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1);
  const data = JSON.parse(jsonText);
  const rows = data.table.rows;

  return rows
    .slice(1)
    .map((row) => {
      const cells = row.c || [];
      const name = cells[0]?.v != null ? String(cells[0].v).trim() : "";
      const prompt = cells[1]?.v != null ? String(cells[1].v).trim() : "";
      return { name, prompt };
    })
    .filter((item) => item.name || item.prompt);
}

async function fetchPrompts() {
  showStatus("프롬프트를 불러오는 중...");
  promptTable.hidden = true;
  promptCards.hidden = true;
  paginationEl.hidden = true;

  try {
    const response = await fetch(SHEETS_URL);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const text = await response.text();
    allPrompts = parseSheetResponse(text);
    currentPage = 1;
    hideStatus();
    renderResults();
  } catch {
    showStatus(
      `프롬프트를 불러오지 못했습니다.<br>Google Sheets가 <strong>링크가 있는 모든 사용자 → 보기</strong>로 공개되어 있는지 확인해 주세요.<br>
      <button type="button" class="status-message__retry" id="retry-button">다시 시도</button>`,
      true
    );
    document.getElementById("retry-button")?.addEventListener("click", fetchPrompts);
  }
}

function filterPrompts(query) {
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    return allPrompts;
  }

  return allPrompts.filter(
    (item) =>
      item.name.toLowerCase().includes(normalized) ||
      item.prompt.toLowerCase().includes(normalized)
  );
}

function getPagedItems(items) {
  const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  if (safePage !== currentPage) {
    currentPage = safePage;
  }

  const start = (currentPage - 1) * PAGE_SIZE;
  return {
    items: items.slice(start, start + PAGE_SIZE),
    totalPages,
    totalItems: items.length,
  };
}

async function copyToClipboard(text) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      /* fall through */
    }
  }

  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.left = "-9999px";
  document.body.appendChild(textarea);
  textarea.select();

  let success = false;
  try {
    success = document.execCommand("copy");
  } catch {
    success = false;
  }

  document.body.removeChild(textarea);
  return success;
}

function createCopyButton(promptText) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "btn-copy";
  button.textContent = "복사";

  button.addEventListener("click", async (event) => {
    event.stopPropagation();
    const copied = await copyToClipboard(promptText);
    if (copied) {
      button.textContent = "복사됨";
      button.classList.add("btn-copy--copied");
      setTimeout(() => {
        button.textContent = "복사";
        button.classList.remove("btn-copy--copied");
      }, 2000);
    } else {
      showToast("복사에 실패했습니다. 다시 시도해 주세요.");
    }
  });

  return button;
}

function createPromptPreview(item) {
  const long = isLongPrompt(item.prompt);

  if (long) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "prompt-preview prompt-preview--clickable";
    button.textContent = item.prompt;
    button.title = "클릭하여 전체 보기";
    button.addEventListener("click", () => openModal(item));
    return button;
  }

  const span = document.createElement("span");
  span.className = "prompt-preview";
  span.textContent = item.prompt;
  return span;
}

function openModal(item) {
  modalPromptText = item.prompt;
  modalTitle.textContent = item.name || "프롬프트";
  modalBody.textContent = item.prompt;
  modalCopyBtn.textContent = "복사";
  modalCopyBtn.classList.remove("btn-copy--copied");
  modal.hidden = false;
  modal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
  modalCopyBtn.focus();
}

function closeModal() {
  modal.hidden = true;
  modal.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
}

function renderTableRows(items) {
  promptTableBody.replaceChildren();

  items.forEach((item) => {
    const row = document.createElement("tr");

    const nameCell = document.createElement("td");
    nameCell.className = "prompt-table__name";
    nameCell.textContent = item.name;

    const promptCell = document.createElement("td");
    promptCell.className = "prompt-table__prompt";
    promptCell.appendChild(createPromptPreview(item));

    const actionCell = document.createElement("td");
    actionCell.className = "prompt-table__actions";
    actionCell.appendChild(createCopyButton(item.prompt));

    row.append(nameCell, promptCell, actionCell);
    promptTableBody.appendChild(row);
  });
}

function renderCards(items) {
  promptCards.replaceChildren();

  items.forEach((item) => {
    const card = document.createElement("article");
    card.className = "prompt-card";

    const name = document.createElement("h2");
    name.className = "prompt-card__name";
    name.textContent = item.name;

    const promptWrapper = document.createElement("div");
    promptWrapper.className = "prompt-card__prompt";
    promptWrapper.appendChild(createPromptPreview(item));

    card.append(name, promptWrapper, createCopyButton(item.prompt));
    promptCards.appendChild(card);
  });
}

function renderPagination(totalPages, totalItems) {
  paginationEl.replaceChildren();

  if (totalItems <= PAGE_SIZE) {
    paginationEl.hidden = true;
    return;
  }

  const info = document.createElement("span");
  info.className = "pagination__info";
  info.textContent = `${totalItems}개 중 ${(currentPage - 1) * PAGE_SIZE + 1}-${Math.min(currentPage * PAGE_SIZE, totalItems)}`;

  const prevBtn = document.createElement("button");
  prevBtn.type = "button";
  prevBtn.className = "pagination__btn";
  prevBtn.textContent = "이전";
  prevBtn.disabled = currentPage === 1;
  prevBtn.addEventListener("click", () => {
    currentPage -= 1;
    renderResults();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  const nextBtn = document.createElement("button");
  nextBtn.type = "button";
  nextBtn.className = "pagination__btn";
  nextBtn.textContent = "다음";
  nextBtn.disabled = currentPage === totalPages;
  nextBtn.addEventListener("click", () => {
    currentPage += 1;
    renderResults();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  paginationEl.append(info, prevBtn);

  for (let page = 1; page <= totalPages; page += 1) {
    const pageBtn = document.createElement("button");
    pageBtn.type = "button";
    pageBtn.className = "pagination__btn";
    if (page === currentPage) {
      pageBtn.classList.add("pagination__btn--active");
    }
    pageBtn.textContent = String(page);
    pageBtn.addEventListener("click", () => {
      currentPage = page;
      renderResults();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
    paginationEl.appendChild(pageBtn);
  }

  paginationEl.appendChild(nextBtn);
  paginationEl.hidden = false;
}

function renderResults() {
  const filtered = filterPrompts(searchQuery);

  if (filtered.length === 0) {
    showStatus(
      searchQuery.trim() ? "검색 결과가 없습니다." : "등록된 프롬프트가 없습니다."
    );
    promptTable.hidden = true;
    promptCards.hidden = true;
    paginationEl.hidden = true;
    return;
  }

  const { items, totalPages, totalItems } = getPagedItems(filtered);

  hideStatus();
  renderTableRows(items);
  renderCards(items);
  renderPagination(totalPages, totalItems);
  promptTable.hidden = false;
  promptCards.hidden = false;
}

const handleSearch = debounce((value) => {
  searchQuery = value;
  currentPage = 1;
  renderResults();
}, 150);

searchInput.addEventListener("input", (event) => {
  handleSearch(event.target.value);
});

searchOrb.addEventListener("click", () => {
  searchInput.focus();
});

modal.querySelectorAll("[data-modal-close]").forEach((el) => {
  el.addEventListener("click", closeModal);
});

modalCopyBtn.addEventListener("click", async () => {
  const copied = await copyToClipboard(modalPromptText);
  if (copied) {
    modalCopyBtn.textContent = "복사됨";
    modalCopyBtn.classList.add("btn-copy--copied");
    setTimeout(() => {
      modalCopyBtn.textContent = "복사";
      modalCopyBtn.classList.remove("btn-copy--copied");
    }, 2000);
  } else {
    showToast("복사에 실패했습니다. 다시 시도해 주세요.");
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !modal.hidden) {
    closeModal();
  }
});

fetchPrompts();
