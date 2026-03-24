const modeSelect = document.getElementById("mode");
const textFormatSelect = document.getElementById("textFormat");
const generateBtn = document.getElementById("generateBtn");
const encapsulateBtn = document.getElementById("encapsulateBtn");
const decapsulateBtn = document.getElementById("decapsulateBtn");
const clearBtn = document.getElementById("clearBtn");
const publicKeyBox = document.getElementById("publicKey");
const secretKeyBox = document.getElementById("secretKey");
const ciphertextBox = document.getElementById("ciphertext");
const sharedSecretBox = document.getElementById("sharedSecret");
const decSharedSecretBox = document.getElementById("decSharedSecret");
const publicKeyBytesEl = document.getElementById("publicKeyBytes");
const secretKeyBytesEl = document.getElementById("secretKeyBytes");
const ciphertextBytesEl = document.getElementById("ciphertextBytes");
const sharedSecretBytesEl = document.getElementById("sharedSecretBytes");
const decSharedSecretBytesEl = document.getElementById("decSharedSecretBytes");
const statusEl = document.getElementById("status");
const copyButtons = document.querySelectorAll(".copy-btn");

const rawHexStore = {
  publicKey: "",
  secretKey: "",
  ciphertext: "",
  sharedSecret: "",
  decSharedSecret: "",
};

function formatHexForDisplay(hexString) {
  if (!hexString) {
    return "";
  }
  if (textFormatSelect.value === "hex") {
    return hexString;
  }
  const chunks = hexString.match(/.{1,2}/g) || [];
  const lines = [];
  for (let i = 0; i < chunks.length; i += 16) {
    const lineChunks = chunks.slice(i, i + 16).map((chunk) => `0x${chunk.toUpperCase()}`);
    const hasMoreAfterLine = i + 16 < chunks.length;
    let line = lineChunks.join(",");
    if (hasMoreAfterLine) {
      line += ",";
    }
    lines.push(line);
  }
  return lines.join("\n");
}

function applyDisplayFormat() {
  publicKeyBox.value = formatHexForDisplay(rawHexStore.publicKey);
  secretKeyBox.value = formatHexForDisplay(rawHexStore.secretKey);
  ciphertextBox.value = formatHexForDisplay(rawHexStore.ciphertext);
  sharedSecretBox.value = formatHexForDisplay(rawHexStore.sharedSecret);
  decSharedSecretBox.value = formatHexForDisplay(rawHexStore.decSharedSecret);
  publicKeyBytesEl.textContent = String(rawHexStore.publicKey.length / 2);
  secretKeyBytesEl.textContent = String(rawHexStore.secretKey.length / 2);
  ciphertextBytesEl.textContent = String(rawHexStore.ciphertext.length / 2);
  sharedSecretBytesEl.textContent = String(rawHexStore.sharedSecret.length / 2);
  decSharedSecretBytesEl.textContent = String(rawHexStore.decSharedSecret.length / 2);
}

function clearAllTextboxes() {
  rawHexStore.publicKey = "";
  rawHexStore.secretKey = "";
  rawHexStore.ciphertext = "";
  rawHexStore.sharedSecret = "";
  rawHexStore.decSharedSecret = "";
  applyDisplayFormat();
}

async function generateKey() {
  clearAllTextboxes();
  statusEl.textContent = "產生中...";

  try {
    const response = await fetch("/api/generate-key", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: modeSelect.value }),
    });
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "未知錯誤");
    }

    rawHexStore.publicKey = data.public_key_hex;
    rawHexStore.secretKey = data.secret_key_hex;
    applyDisplayFormat();
    statusEl.textContent = `完成，使用模式: ${data.used_mode}`;
  } catch (err) {
    statusEl.textContent = `失敗: ${err.message}`;
  }
}

async function encapsulate() {
  rawHexStore.ciphertext = "";
  rawHexStore.sharedSecret = "";
  rawHexStore.decSharedSecret = "";
  applyDisplayFormat();

  if (!rawHexStore.publicKey) {
    statusEl.textContent = "請先 Generate Key，或貼上 public key hex。";
    return;
  }

  statusEl.textContent = "Encapsulation 中...";

  try {
    const response = await fetch("/api/encapsulate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode: modeSelect.value,
        public_key_hex: rawHexStore.publicKey,
      }),
    });
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "未知錯誤");
    }

    rawHexStore.ciphertext = data.ciphertext_hex;
    rawHexStore.sharedSecret = data.shared_secret_hex;
    applyDisplayFormat();
    statusEl.textContent = `Encapsulation 完成，使用模式: ${data.used_mode}`;
  } catch (err) {
    statusEl.textContent = `失敗: ${err.message}`;
  }
}

async function decapsulate() {
  rawHexStore.decSharedSecret = "";
  applyDisplayFormat();

  if (!rawHexStore.secretKey || !rawHexStore.ciphertext) {
    statusEl.textContent = "請先產生 secret key 與 ciphertext。";
    return;
  }

  statusEl.textContent = "Decapsulation 中...";

  try {
    const response = await fetch("/api/decapsulate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode: modeSelect.value,
        secret_key_hex: rawHexStore.secretKey,
        ciphertext_hex: rawHexStore.ciphertext,
      }),
    });
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "未知錯誤");
    }

    rawHexStore.decSharedSecret = data.shared_secret_hex;
    applyDisplayFormat();
    statusEl.textContent = `Decapsulation 完成，使用模式: ${data.used_mode}`;
  } catch (err) {
    statusEl.textContent = `失敗: ${err.message}`;
  }
}

function clearAll() {
  clearAllTextboxes();
  statusEl.textContent = "已清空所有欄位。";
}

async function copyTextboxContent(textareaId) {
  const target = document.getElementById(textareaId);
  if (!target) {
    statusEl.textContent = "失敗: 找不到要複製的欄位。";
    return;
  }

  const text = target.value;
  if (!text) {
    statusEl.textContent = "提示: 此欄位目前是空的。";
    return;
  }

  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
    } else {
      target.focus();
      target.select();
      document.execCommand("copy");
      target.setSelectionRange(0, 0);
    }
    statusEl.textContent = `已複製 ${textareaId} 內容。`;
  } catch (err) {
    statusEl.textContent = `失敗: 無法複製內容。${err?.message ? ` (${err.message})` : ""}`;
  }
}

generateBtn.addEventListener("click", generateKey);
encapsulateBtn.addEventListener("click", encapsulate);
decapsulateBtn.addEventListener("click", decapsulate);
clearBtn.addEventListener("click", clearAll);
textFormatSelect.addEventListener("change", applyDisplayFormat);
copyButtons.forEach((button) => {
  button.addEventListener("click", () => copyTextboxContent(button.dataset.target));
});
