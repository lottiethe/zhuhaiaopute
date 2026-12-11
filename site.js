const form = document.querySelector("#rfq");
const output = document.querySelector("#output");
const copy = document.querySelector("#copy");
const formStatus = document.querySelector("#form-status");
const copyStatus = document.querySelector("#copy-status");
const wechatStatus = document.querySelector("#wechat-status");
const languageButton = document.querySelector("#language");
const header = document.querySelector(".header");
const metaDescription = document.querySelector('meta[name="description"]');
const titles = { zh: document.title, en: "Zhuhai Aopute Electronics Co., Ltd. | Custom wire harnesses" };
const descriptions = {
  zh: metaDescription.content,
  en: "Zhuhai Aopute Electronics designs and manufactures wire harnesses and electronic connector assemblies."
};

function syncHeaderHeight() {
  document.documentElement.style.setProperty("--header-height", header.offsetHeight + "px");
}

syncHeaderHeight();
new ResizeObserver(syncHeaderHeight).observe(header);

const translations = [
  ["[data-en]", "textContent", "data-en"],
  ["[data-en-label]", "aria-label", "data-en-label"],
  ["[data-en-placeholder]", "placeholder", "data-en-placeholder"],
].flatMap(([selector, property, source]) =>
  Array.from(document.querySelectorAll(selector), element => ({
    element, property,
    zh: property === "textContent" ? element.textContent : element.getAttribute(property),
    en: element.getAttribute(source)
  }))
);

const fields = [
  ["company", "公司名称", "Company name"],
  ["contact", "联系人", "Contact name"],
  ["phone", "手机号", "Phone number"],
  ["product", "产品类型", "Product type"],
  ["volume", "预计用量", "Estimated volume"],
  ["delivery", "期望交期", "Expected delivery"],
  ["requirements", "需求说明", "Requirements"]
];
const productNames = {
  harness: ["电子线束", "Wire harness"],
  connector: ["电子接插件", "Electronic connector"],
  other: ["其他或暂不确定", "Other or unsure"]
};
let language = "zh";
let formMessage;
let copyMessage;
let wechatMessage;
let prepared = false;
const messages = {
  zh: {
    missing: label => "请填写" + label + "。",
    changed: "信息已修改，请重新生成询价文字。",
    copied: "已复制，可以打开微信粘贴。",
    manual: "自动复制不可用，请长按或手动复制已选文字。",
    accountCopied: "已复制，请到微信搜索。",
    accountManual: "请长按上方号码复制，或在微信里手动输入。",
    greeting: "您好，想咨询线束加工。",
    closing: "请帮忙确认能否加工，以及报价还需哪些资料。若有图纸或样品照片，我会一并发来。谢谢。"
  },
  en: {
    missing: label => "Please enter: " + label + ".",
    changed: "Your details changed. Generate a fresh inquiry.",
    copied: "Copied. Open WeChat to paste the inquiry.",
    manual: "Automatic copying is unavailable. Select and copy the text manually.",
    accountCopied: "Copied. Search for the number in WeChat.",
    accountManual: "Select the number to copy it, or enter it manually in WeChat.",
    greeting: "Hello, I would like a quote for custom wire harness manufacturing.",
    closing: "Please confirm whether you can manufacture this and what else you need for a quote. I will send any drawings or sample photos separately. Thank you."
  }
};

function updateStatuses() {
  const text = messages[language];
  const labelIndex = language === "zh" ? 1 : 2;
  formStatus.textContent = formMessage?.field
    ? text.missing(fields.find(field => field[0] === formMessage.field)[labelIndex])
    : text[formMessage?.key] || "";
  copyStatus.textContent = text[copyMessage] || "";
  wechatStatus.textContent = text[wechatMessage] || "";
}

function renderInquiry() {
  const contactData = new FormData(form);
  const index = language === "zh" ? 1 : 2;
  const text = messages[language];
  const lines = [text.greeting];
  for (const field of fields) {
    const value = String(contactData.get(field[0]) || "").trim();
    if (!value) continue;
    const label = field[index];
    const displayValue = field[0] === "product" ? productNames[value][index - 1] : value;
    lines.push(label + (language === "zh" ? "：" : ": ") + displayValue);
  }
  lines.push(text.closing);
  output.value = lines.join("\n");
}

function setLanguage(next) {
  language = next;
  document.documentElement.lang = next === "zh" ? "zh-CN" : "en";
  document.title = titles[next];
  metaDescription.content = descriptions[next];
  for (const { element, property, ...text } of translations) {
    if (property === "textContent") element.textContent = text[next];
    else element.setAttribute(property, text[next]);
  }
  languageButton.textContent = next === "zh" ? "EN" : "中文";
  languageButton.lang = next === "zh" ? "en" : "zh-CN";
  languageButton.setAttribute("aria-label", next === "zh" ? "English" : "简体中文");
  if (prepared) renderInquiry();
  updateStatuses();
  document.dispatchEvent(new Event("site-language-change"));
}
languageButton.addEventListener("click", () => setLanguage(language === "zh" ? "en" : "zh"));

form.addEventListener("submit", event => {
  event.preventDefault();
  const firstMissing = Array.from(form.querySelectorAll("[required]")).find(input => !input.value.trim());
  if (firstMissing) {
    formMessage = { field: firstMissing.name };
    firstMissing.focus();
    updateStatuses();
    return;
  }
  prepared = true;
  formMessage = undefined;
  copyMessage = undefined;
  renderInquiry();
  copy.disabled = false;
  updateStatuses();
});
form.addEventListener("input", () => {
  if (!prepared) {
    if (formMessage?.field) formMessage = undefined;
    updateStatuses();
    return;
  }
  prepared = false;
  output.value = "";
  copy.disabled = true;
  copyMessage = undefined;
  formMessage = { key: "changed" };
  updateStatuses();
});
form.addEventListener("reset", () => {
  prepared = false;
  output.value = "";
  copy.disabled = true;
  formMessage = undefined;
  copyMessage = undefined;
  updateStatuses();
});

async function tryCopy(value) {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    return false;
  }
}
copy.addEventListener("click", async () => {
  const copied = await tryCopy(output.value);
  if (!copied) {
    output.focus();
    output.select();
  }
  copyMessage = copied ? "copied" : "manual";
  updateStatuses();
});
document.querySelector("#copy-wechat").addEventListener("click", async () => {
  const copied = await tryCopy(document.querySelector("#wechat").textContent);
  wechatMessage = copied ? "accountCopied" : "accountManual";
  updateStatuses();
});
