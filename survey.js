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
  if (!surveyFields.hidden) submit.disabled = false;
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
  if (!endpoint) {
    event.preventDefault();
    showError("아직 응답 접수가 열리지 않았습니다. 잠시 후 다시 시도해 주세요.");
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

let nextInformationRequest = 0;
let pendingInformationRequest = null;

function replaceWorkshopList(section, list, rows, renderRow) {
  const fragment = document.createDocumentFragment();
  for (const row of rows) fragment.append(renderRow(row));
  list.replaceChildren(fragment);
  section.hidden = rows.length === 0;
}

function renderWorkshopInformation(data) {
  if (typeof data.settings.title === "string") {
    workshopTitle.textContent = data.settings.title || defaultWorkshopTitle;
    document.title = workshopTitle.textContent + " · 사전 설문";
  }
  if (typeof data.settings.day1Time === "string") {
    workshopDay1.textContent = data.settings.day1Time || "일정 미정";
  }
  if (typeof data.settings.day2Time === "string") {
    workshopDay2.textContent = data.settings.day2Time || "일정 미정";
  }

  replaceWorkshopList(workshopSchedule, workshopScheduleList, data.schedule, (row) => {
    const item = document.createElement("li");
    const time = [row.start, row.end].filter(Boolean).join("~");
    item.textContent = [row.session, time, row.type, row.content].filter(Boolean).join(" · ");
    return item;
  });

  replaceWorkshopList(workshopNotices, workshopNoticeList, data.notices, (row) => {
    const item = document.createElement("li");
    const title = document.createElement(row.important ? "strong" : "span");
    title.textContent = [row.date, row.title].filter(Boolean).join(" · ");
    item.append(title);
    if (row.content) {
      const details = document.createElement("p");
      details.textContent = row.content;
      item.append(details);
    }
    return item;
  });
}

function showWorkshopInformationError() {
  workshopInfoStatus.textContent = "최신 연수 안내를 불러오지 못했습니다.";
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

    if (data && data.ok && data.settings && Array.isArray(data.schedule) && Array.isArray(data.notices)) {
      renderWorkshopInformation(data);
      workshopInfoStatus.hidden = true;
    } else {
      showWorkshopInformationError();
    }
  }

  const timeout = window.setTimeout(() => finish(), 10000);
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
