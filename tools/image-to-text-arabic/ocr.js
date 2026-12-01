"use strict";

const controls = document.getElementById("ocr-controls");
const fileInput = document.getElementById("ocr-file");
const language = document.getElementById("ocr-language");
const runButton = document.getElementById("ocr-run");
const sampleButton = document.getElementById("ocr-sample");
const clearButton = document.getElementById("ocr-clear");
const copyButton = document.getElementById("ocr-copy");
const preview = document.getElementById("ocr-preview");
const image = document.getElementById("ocr-image");
const text = document.getElementById("ocr-text");
const status = document.getElementById("ocr-status");

const cdn = "https://cdn.jsdelivr.net/npm/";
const tesseract = cdn + "tesseract.js@6.0.1/dist/";
const imageLimit = 8 * 1024 * 1024;
const pixelLimit = 12_000_000;
let source = null;
let previewUrl = null;
let busy = false;

function refreshControls() {
  fileInput.disabled = busy;
  language.disabled = busy;
  sampleButton.disabled = busy;
  runButton.disabled = busy || !source;
  clearButton.disabled = busy || (!source && !text.value);
  text.readOnly = busy;
  copyButton.disabled = busy || !text.value.trim();
}

function setBusy(next) {
  busy = next;
  refreshControls();
}

async function setSource(file) {
  if (!["image/jpeg", "image/png"].includes(file.type)) {
    status.textContent = "اختر صورة بصيغة JPG أو PNG.";
    return false;
  }
  if (file.size > imageLimit) {
    status.textContent = "حجم الصورة يتجاوز 8 ميبيبايت. صغّر الملف ثم حاول مجددًا.";
    return false;
  }

  const url = URL.createObjectURL(file);
  let accepted = false;
  try {
    const candidate = new Image();
    candidate.src = url;
    await candidate.decode();
    if (candidate.naturalWidth * candidate.naturalHeight > pixelLimit) {
      status.textContent = "أبعاد الصورة تتجاوز 12 مليون بكسل. قصّ الجزء المطلوب أو صغّر الأبعاد.";
      return false;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = url;
    source = file;
    image.src = previewUrl;
    preview.hidden = false;
    text.value = "";
    accepted = true;
    status.textContent = "الصورة جاهزة للقراءة.";
    return true;
  } catch {
    status.textContent = "تعذّر فتح الصورة. تأكّد من الملف أو اختر صورة أخرى.";
    return false;
  } finally {
    if (!accepted) URL.revokeObjectURL(url);
  }
}

function loadEngine() {
  if (window.Tesseract) return Promise.resolve(window.Tesseract);

  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = tesseract + "tesseract.min.js";
    script.integrity = "sha384-r1ru3tcf6FhnCFR4B7pIFG+BhFF9LlFtz/P1y4pblWn3AGs9y3lBx5SKLNf4+rED";
    script.crossOrigin = "anonymous";
    script.onload = () => resolve(window.Tesseract);
    script.onerror = () => {
      script.remove();
      reject(new Error("OCR engine unavailable"));
    };
    document.head.append(script);
  });
}

async function extractText() {
  text.value = "";
  status.textContent = "جارٍ تحميل محرّك القراءة ونموذج اللغة…";
  let worker;
  let percentage = -1;
  try {
    const engine = await loadEngine();
    worker = await new Promise((resolve, reject) => {
      engine.createWorker(language.value.split("+"), engine.OEM.LSTM_ONLY, {
        workerPath: tesseract + "worker.min.js",
        corePath: cdn + "tesseract.js-core@6.0.0",
        logger(message) {
          if (message.status !== "recognizing text") return;
          const nextPercentage = Math.floor(message.progress * 10) * 10;
          if (nextPercentage === percentage) return;
          percentage = nextPercentage;
          status.textContent = "جارٍ استخراج النص… " + percentage + "٪";
        },
        errorHandler: reject
      }).then(resolve, reject);
    });
    status.textContent = "جارٍ استخراج النص…";
    const result = await worker.recognize(source);
    text.value = result.data.text.trim();
    status.textContent = text.value
      ? "اكتملت القراءة. يمكنك مراجعة النص ونسخه."
      : "لم يظهر نص مقروء. جرّب صورة أوضح أو قصّ الجزء المطلوب.";
  } catch {
    status.textContent = "تعذّر استخراج النص. تحقّق من الاتصال ثم أعد المحاولة.";
  } finally {
    if (worker) await worker.terminate();
  }
}

fileInput.addEventListener("change", async () => {
  const [file] = fileInput.files;
  if (!file) return;
  fileInput.value = "";
  setBusy(true);
  try {
    await setSource(file);
  } finally {
    setBusy(false);
  }
});

sampleButton.addEventListener("click", async () => {
  setBusy(true);
  try {
    status.textContent = "جارٍ فتح الصورة الجاهزة…";
    const response = await fetch("library-note.png");
    if (!response.ok) throw new Error("Sample unavailable");
    if (await setSource(await response.blob())) await extractText();
  } catch {
    status.textContent = "تعذّر فتح الصورة الجاهزة. جرّب اختيار صورة من جهازك.";
  } finally {
    setBusy(false);
  }
});

runButton.addEventListener("click", async () => {
  setBusy(true);
  try {
    await extractText();
  } finally {
    setBusy(false);
  }
});

clearButton.addEventListener("click", () => {
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl = null;
  source = null;
  image.removeAttribute("src");
  preview.hidden = true;
  text.value = "";
  status.textContent = "مُسحت الصورة والنص.";
  refreshControls();
  fileInput.focus();
});

copyButton.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(text.value);
    status.textContent = "نُسخ النص.";
  } catch {
    text.focus();
    text.select();
    status.textContent = "حُدّد النص. انسخه من لوحة المفاتيح أو من قائمة النسخ.";
  }
});

text.addEventListener("input", refreshControls);
controls.hidden = false;
refreshControls();
