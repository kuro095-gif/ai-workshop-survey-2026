"use strict";

for (const image of document.querySelectorAll("img")) {
  const hideMissingImage = () => { image.hidden = true; };
  image.addEventListener("error", hideMissingImage);
  if (image.complete && !image.naturalWidth) hideMissingImage();
}

const choices = {
  "schools": [
    "초등학교",
    "중학교",
    "고등학교",
    "특수학교",
    "기타"
  ],
  "tools": [
    "ChatGPT(무료)",
    "ChatGPT(유료)",
    "Claude(무료)",
    "Claude(유료)",
    "Gemini(무료)",
    "Gemini(유료)",
    "아이모두",
    "기타 도구 사용 중",
    "현재 사용하는 AI 도구가 없음"
  ],
  "times": [
    "사용하지 않음",
    "2시간 미만",
    "2시간 이상~5시간 미만",
    "5시간 이상~10시간 미만",
    "10시간 이상"
  ],
  "activities": [
    "간단한 정보 검색 및 글 작성",
    "엑셀·PDF 자료의 내용 파악 및 정리",
    "GitHub를 사용하지 않고 간단한 웹앱 배포",
    "Microsoft Edge 또는 Chrome의 사이드바에서 AI 도구 활용",
    "API를 활용한 웹앱 제작 및 배포",
    "MCP를 활용해 AI에서 외부 도구 연결 및 제어",
    "MCP 서버 구축",
    "해당하는 작업이 없음"
  ]
};
const form = document.getElementById("survey");
const applicationFields = document.getElementById("application-fields");
const surveyFields = document.getElementById("survey-fields");
const otherField = document.getElementById("other-tool-field");
const otherInput = document.getElementById("other-tool");
const submit = document.getElementById("submit-button");
const status = document.getElementById("form-status");
const phone = document.getElementById("phone");
const submissionId = document.getElementById("submission-id");
let surveyReady = false;

function renderChoices(containerId, name, values, type) {
  const container = document.getElementById(containerId);
  for (const [index, value] of values.entries()) {
    const label = document.createElement("label");
    label.className = "choice";
    const input = document.createElement("input");
    input.type = type;
    input.name = name;
    input.value = value;
    input.required = type === "radio" && index === 0;
    const caption = document.createElement("span");
    caption.textContent = value;
    label.append(input, caption);
    container.append(label);
  }
}

renderChoices("school-levels", "school", choices.schools, "radio");
renderChoices("ai-tools", "tools", choices.tools, "checkbox");
renderChoices("use-time", "useTime", choices.times, "radio");
renderChoices("activities", "activities", choices.activities, "checkbox");

const toolInputs = [...form.querySelectorAll('input[name="tools"]')];
const activityInputs = [...form.querySelectorAll('input[name="activities"]')];
const other = toolInputs[toolInputs.length - 2];

function updateConsent() {
  const answer = form.querySelector('input[name="consent"]:checked')?.value;
  const enabled = answer === "동의함";
  document.getElementById("declined").hidden = answer !== "동의하지 않음";
  for (const section of [applicationFields, surveyFields]) {
    section.hidden = !enabled;
    for (const field of section.querySelectorAll("input, textarea, button")) field.disabled = !enabled;
  }
  updateOther();
  submit.disabled = !enabled || !surveyReady;
}

function updateOther() {
  otherField.hidden = !other.checked;
  otherInput.disabled = otherField.hidden || surveyFields.hidden;
  otherInput.required = !otherInput.disabled;
}

function enforceExclusiveChoice(inputs, event) {
  const none = inputs[inputs.length - 1];
  if (!inputs.includes(event.target) || !event.target.checked) return;
  if (event.target === none) {
    for (const input of inputs.slice(0, -1)) input.checked = false;
  } else {
    none.checked = false;
  }
}

form.addEventListener("change", (event) => {
  if (event.target.name === "consent") updateConsent();
  enforceExclusiveChoice(toolInputs, event);
  enforceExclusiveChoice(activityInputs, event);
  updateOther();
  status.hidden = true;
});
phone.addEventListener("input", () => phone.setCustomValidity(""));

function showError(message, field) {
  status.textContent = message;
  status.hidden = false;
  if (field) field.focus();
}

function restoreForm() {
  updateConsent();
  submit.textContent = "설문 제출";
  submit.disabled = surveyFields.hidden || !surveyReady;
}
window.addEventListener("pageshow", restoreForm);
restoreForm();

form.addEventListener("submit", (event) => {
  const endpoint = window.SURVEY_ENDPOINT;
  const mobile = phone.value.replace(/[\s()-]/g, "").replace(/^\+82/, "0");
  if (!/^01[016789]\d{7,8}$/.test(mobile)) {
    event.preventDefault();
    phone.setCustomValidity("휴대폰 번호를 확인해 주세요.");
    phone.reportValidity();
    return;
  }
  if (!toolInputs.some((field) => field.checked) || !activityInputs.some((field) => field.checked)) {
    event.preventDefault();
    const target = !toolInputs.some((field) => field.checked) ? toolInputs[0] : activityInputs[0];
    showError("선택이 필요한 항목에 답해 주세요.", target);
    return;
  }
  if (!endpoint || !surveyReady) {
    event.preventDefault();
    showError("접수 연결을 확인하고 있습니다. 잠시 후 다시 시도하거나 이메일로 문의해 주세요.");
    return;
  }
  form.action = endpoint;
  if (!submissionId.value) {
    submissionId.value = Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, "0")).join("");
  }
  status.hidden = true;
  submit.disabled = true;
  submit.textContent = "응답을 저장하고 있습니다…";
});

// 사전 설문의 공개 안내를 시트에서 갱신합니다.
const workshopTitle = document.getElementById("workshop-title");
const workshopDay1 = document.getElementById("workshop-day-1");
const workshopDay2 = document.getElementById("workshop-day-2");
const workshopInfoStatus = document.getElementById("workshop-info-status");
const workshopSchedule = document.getElementById("workshop-schedule");
const workshopScheduleList = document.getElementById("workshop-schedule-list");
const workshopNotices = document.getElementById("workshop-notices");
const workshopNoticeList = document.getElementById("workshop-notice-list");
const defaultWorkshopTitle = workshopTitle.textContent;
const workshopFormat = document.getElementById("workshop-format");
const workshopOverview = document.getElementById("workshop-overview");
const workshopPreparation = document.getElementById("workshop-preparation");

let nextInformationRequest = 0;
let pendingInformationRequest = null;

const scheduleTabs = document.getElementById("workshop-schedule-tabs");
let scheduleSessions = [];
let selectedSchedule = "";
let scheduleSignature = "";
let noticesSignature = "";
let preparationSignature = "";

function updatePreparationCount() {
  const fields = [...workshopPreparation.querySelectorAll('input[type="checkbox"]')];
  document.getElementById("preparation-count").textContent = fields.filter(x => x.checked).length + " / " + fields.length + " 준비 완료";
}
workshopPreparation.addEventListener("change", updatePreparationCount);

function renderPreparation(values) {
  if (!values.length || preparationSignature === JSON.stringify(values)) return;
  const initial = !preparationSignature;
  preparationSignature = JSON.stringify(values);
  const checkedIndexes = new Set([...workshopPreparation.querySelectorAll("input")].flatMap((x,i) => x.checked ? [i] : []));
  const checked = new Set([...workshopPreparation.querySelectorAll("label")].filter(x => x.querySelector("input").checked).map(x => x.dataset.value || x.textContent.trim()));
  workshopPreparation.replaceChildren(...values.map((value,index) => {
    const label = document.createElement("label");
    label.className = "prep-card"; label.dataset.value = value;
    const input = document.createElement("input"); input.type = "checkbox"; input.checked = checked.has(value) || (initial && checkedIndexes.has(index));
    const body = document.createElement("span");
    const title = document.createElement("strong");
    const detail = document.createElement("small");
    const parts = value.match(/^(.*?)\s*\((.*)\)\s*$/);
    title.textContent = parts ? parts[1] : value;
    if (parts) detail.textContent = parts[2];
    body.append(title); if (parts) body.append(detail);
    label.append(input, body); return label;
  }));
  updatePreparationCount();
}

function renderSelectedSchedule() {
  const index = scheduleSessions.findIndex(group => group.session === selectedSchedule);
  const group = scheduleSessions[index];
  if (!group) return;
  [...scheduleTabs.children].forEach((tab,i) => {
    tab.setAttribute("aria-selected", String(i === index));
    tab.tabIndex = i === index ? 0 : -1;
  });
  workshopScheduleList.setAttribute("aria-labelledby", "schedule-tab-" + index);
  workshopScheduleList.replaceChildren(...group.rows.map(row => {
    const item = document.createElement("article");
    item.className = "timeline-row" + (/휴식/.test(row.type) ? " is-break" : "");
    const clock = document.createElement("div"); clock.className = "timeline-time";
    const from = document.createElement("time"); from.textContent = row.start || "";
    const to = document.createElement("span"); to.textContent = row.end ? "– " + row.end : "";
    clock.append(from,to);
    const body = document.createElement("div"); body.className = "timeline-content";
    const heading = document.createElement("div"); heading.className = "timeline-heading";
    const title = document.createElement("h3"); title.textContent = row.type || "실습";
    heading.append(title);
    const minutes = time => { const parts = String(time).split(":").map(Number); return parts.length === 2 && parts.every(Number.isFinite) ? parts[0] * 60 + parts[1] : NaN; };
    const duration = minutes(row.end) - minutes(row.start);
    if (duration > 0 && duration < 240) { const badge = document.createElement("span"); badge.className = "duration"; badge.textContent = duration + "분"; heading.append(badge); }
    const details = document.createElement("p"); details.textContent = row.content || "";
    body.append(heading,details); item.append(clock,body); return item;
  }));
}
function renderSchedule(rows) {
  workshopSchedule.hidden = rows.length === 0;
  const signature = JSON.stringify(rows);
  if (signature === scheduleSignature) return;
  scheduleSignature = signature;
  const groups = new Map();
  for (const row of rows) { const session = row.session || "공통"; if (!groups.has(session)) groups.set(session,[]); groups.get(session).push(row); }
  scheduleSessions = [...groups].map(([session,rows]) => ({session,rows}));
  if (!groups.has(selectedSchedule)) selectedSchedule = scheduleSessions[0]?.session || "";
  scheduleTabs.replaceChildren(...scheduleSessions.map((group,i) => {
    const button = document.createElement("button"); button.type = "button";
    button.id = "schedule-tab-" + i; button.setAttribute("role","tab");
    button.setAttribute("aria-controls","workshop-schedule-list");
    button.textContent = group.session.replace(/일차/g,"차");
    button.addEventListener("click",() => { selectedSchedule = group.session; renderSelectedSchedule(); });
    button.addEventListener("keydown",event => {
      const tabs = [...scheduleTabs.children];
      let next;
      if (event.key === "ArrowRight") next = (i + 1) % tabs.length;
      if (event.key === "ArrowLeft") next = (i - 1 + tabs.length) % tabs.length;
      if (event.key === "Home") next = 0;
      if (event.key === "End") next = tabs.length - 1;
      if (next !== undefined) { event.preventDefault(); tabs[next].click(); tabs[next].focus(); }
    });
    return button;
  }));
  renderSelectedSchedule();
}
function renderNotices(rows) {
  workshopNotices.hidden = rows.length === 0;
  if (noticesSignature === JSON.stringify(rows)) return;
  noticesSignature = JSON.stringify(rows);
  workshopNoticeList.replaceChildren(...rows.map(row => {
    const card = document.createElement("article"); card.className = "notice-card" + (row.important ? " is-important" : "");
    const meta = document.createElement("div"); meta.className = "notice-meta";
    const label = document.createElement("span"); label.textContent = row.important ? "꼭 확인해 주세요" : "안내";
    const date = document.createElement("time"); date.textContent = row.date || ""; meta.append(label,date);
    const heading = document.createElement("h3"); heading.textContent = row.title || "연수 안내";
    const content = document.createElement("p"); content.textContent = row.content || "";
    card.append(meta,heading,content); return card;
  }));
}
function renderWorkshopInformation(data) {
  if (typeof data.settings.format === "string" && data.settings.format) workshopFormat.textContent = data.settings.format;
  if (typeof data.settings.overview === "string" && data.settings.overview) workshopOverview.textContent = data.settings.overview;
  const preparation = Array.isArray(data.settings.preparation) ? data.settings.preparation.filter(x => typeof x === "string" && x.trim()) : [];
  renderPreparation(preparation);
  if (typeof data.settings.title === "string") {
    workshopTitle.textContent = data.settings.title || defaultWorkshopTitle;
    document.title = workshopTitle.textContent + " · 사전 설문";
  }
  for (const [element,value] of [[workshopDay1,data.settings.day1Time],[workshopDay2,data.settings.day2Time]]) {
    if (typeof value === "string" && value) element.textContent = value.split(" · ")[0];
  }
  renderSchedule(data.schedule);
  renderNotices(data.notices);
}

function showWorkshopInformationError() {
  workshopInfoStatus.textContent = surveyReady ? "최신 안내 갱신이 지연되고 있습니다. 잠시 후 자동으로 다시 확인합니다." : "접수 연결을 확인하지 못했습니다. 잠시 후 다시 시도하거나 이메일로 문의해 주세요.";
  workshopInfoStatus.hidden = false;
}

window.receiveWorkshopSurveyInfo = (data) => {
  if (data && pendingInformationRequest && data.requestId === pendingInformationRequest.id) {
    pendingInformationRequest.finish(data);
  }
};

function refreshWorkshopInformation() {
  if (document.hidden || pendingInformationRequest) return;
  if (!window.SURVEY_ENDPOINT) {
    showWorkshopInformationError();
    return;
  }

  let url;
  try {
    url = new URL(window.SURVEY_ENDPOINT);
  } catch (error) {
    showWorkshopInformationError();
    return;
  }

  const id = Date.now().toString(36) + "-" + (++nextInformationRequest);
  url.searchParams.set("view", "surveyInfo");
  url.searchParams.set("callback", "receiveWorkshopSurveyInfo");
  url.searchParams.set("requestId", id);

  // Apps Script의 공개 안내 응답을 외부 정적 페이지에서 불러옵니다.
  const script = document.createElement("script");
  script.src = url.href;

  function finish(data) {
    if (!pendingInformationRequest || pendingInformationRequest.id !== id) return;
    window.clearTimeout(timeout);
    pendingInformationRequest = null;
    script.remove();

    if (data && data.ok && data.surveyReady === true && data.settings && Array.isArray(data.schedule) && Array.isArray(data.notices)) {
      const firstConnection = !surveyReady;
      surveyReady = true;
      if (firstConnection) restoreForm();
      renderWorkshopInformation(data);
      workshopInfoStatus.hidden = true;
    } else {
      showWorkshopInformationError();
    }
  }

  const timeout = window.setTimeout(() => finish(), 20000);
  pendingInformationRequest = { id, finish };
  script.addEventListener("error", () => finish());
  script.addEventListener("load", () => finish());
  document.head.append(script);
}

refreshWorkshopInformation();
window.addEventListener("pageshow", (event) => {
  if (event.persisted) refreshWorkshopInformation();
});
document.addEventListener("visibilitychange", refreshWorkshopInformation);
window.setInterval(refreshWorkshopInformation, 15000);
