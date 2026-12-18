"use strict";

const form = document.querySelector("#submission");
const fields = form.querySelector("fieldset");
const programName = form.querySelector("#program-name");
const author = form.querySelector("#author");
const contact = form.querySelector("#contact");
const program = form.querySelector("#package");
const repository = form.querySelector("#repository");
const readme = form.querySelector("#readme");
const errorLine = form.querySelector("#form-error");
const handoff = form.querySelector("#handoff");
const download = form.querySelector("#archive-name");
const maxBytes = 25_000_000;

// Store the original bytes in a UTF-8 ZIP without loading third-party scripts on the form.
const crcTable = Uint32Array.from({ length: 256 }, (_, value) => {
  for (let bit = 0; bit < 8; bit++) value = (value >>> 1) ^ (value & 1 ? 0xedb88320 : 0);
  return value;
});

async function submissionZip(entries) {
  const local = [];
  const directory = [];
  const encoder = new TextEncoder();
  let offset = 0;
  let directorySize = 0;
  for (const [path, file] of entries) {
    const name = encoder.encode(path);
    const bytes = new Uint8Array(await file.arrayBuffer());
    let crc = 0xffffffff;
    for (const byte of bytes) crc = (crc >>> 8) ^ crcTable[(crc ^ byte) & 255];

    const header = new DataView(new ArrayBuffer(30));
    header.setUint32(0, 0x04034b50, true);
    header.setUint16(4, 20, true);
    header.setUint16(6, 0x0800, true);
    header.setUint16(12, 0x0021, true); // Fixed ZIP date: 1980-01-01.
    header.setUint32(14, ~crc, true);
    header.setUint32(18, bytes.length, true);
    header.setUint32(22, bytes.length, true);
    header.setUint16(26, name.length, true);
    local.push(header, name, bytes);

    const record = new DataView(new ArrayBuffer(46));
    record.setUint32(0, 0x02014b50, true);
    record.setUint16(4, 20, true);
    new Uint8Array(record.buffer).set(new Uint8Array(header.buffer, 4), 6);
    record.setUint32(42, offset, true);
    directory.push(record, name);
    directorySize += record.byteLength + name.length;
    offset += header.byteLength + name.length + bytes.length;
  }
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, entries.length, true);
  end.setUint16(10, entries.length, true);
  end.setUint32(12, directorySize, true);
  end.setUint32(16, offset, true);
  return new Blob([...local, ...directory, end], { type: "application/zip" });
}

function clearSubmission() {
  if (download.hasAttribute("href")) URL.revokeObjectURL(download.href);
  download.removeAttribute("href");
  download.textContent = "";
  handoff.hidden = true;
  errorLine.textContent = "";
  for (const input of form.querySelectorAll("input")) input.setCustomValidity("");
}

function validate() {
  for (const input of [programName, author]) {
    if (!input.value.trim()) input.setCustomValidity("空白以外の文字を入力してください。");
  }
  if (!/^(?:@[a-z\d](?:[a-z\d-]{0,37}[a-z\d])?|[^\s@]+@[^\s@]+\.[^\s@]+)$/i.test(contact.value.trim())) {
    contact.setCustomValidity("メールアドレスまたは @ から始まる GitHub ユーザー名を入力してください。");
  }
  if (!program.files.length && !repository.value) {
    repository.setCustomValidity("プログラム本体か GitHub URL の少なくとも一方を指定してください。");
  } else if (repository.value && !/^https:\/\/github\.com\/[a-z\d-]+\/(?!\.{1,2}\/?$)[a-z\d._-]+\/?$/i.test(repository.value)) {
    repository.setCustomValidity("https://github.com/作者名/リポジトリ名 の形式で入力してください。");
  }
  for (const input of [program, readme]) {
    const file = input.files[0];
    if (!file) continue;
    if (!file.size || /[\\/:*?"<>|\x00-\x1f]/.test(file.name) ||
        !input.accept.split(",").some(ext => file.name.toLowerCase().endsWith(ext))) {
      input.setCustomValidity(`空でない、対応形式のファイルを選択してください（${input.accept}）。`);
    }
  }
  return form.reportValidity();
}

form.addEventListener("input", clearSubmission);
form.addEventListener("reset", clearSubmission);
form.addEventListener("submit", async event => {
  event.preventDefault();
  clearSubmission();
  if (!validate()) return;

  const info = [
    "S-Quat 掲載申請（非公開・配布禁止）",
    `プログラム名：${programName.value.trim()}`,
    `作者：${author.value.trim()}`,
    `連絡先（掲載不可）：${contact.value.trim()}`,
    `GitHub URL：${repository.value || "なし"}`,
    `プログラム本体：${program.files[0]?.name || "なし"}`,
    `README：${readme.files[0]?.name || "なし"}`
  ];
  const entries = [["PRIVATE-application.txt", new Blob(["\uFEFF", info.join("\r\n")])]];
  if (program.files.length) entries.push([`program/${program.files[0].name}`, program.files[0]]);
  if (readme.files.length) entries.push([`docs/${readme.files[0].name}`, readme.files[0]]);

  fields.disabled = true;
  try {
    const size = entries.reduce((sum, [, file]) => sum + file.size, 0);
    const zip = size <= maxBytes ? await submissionZip(entries) : null;
    if (!zip || zip.size > maxBytes) {
      errorLine.textContent = "提出用 ZIP が 25 MB を超えます。容量を減らすか、本体の代わりに GitHub URL を指定してください。";
      return;
    }
    download.download = `S-Quat-private-${Date.now()}.zip`;
    download.textContent = download.download;
    download.href = URL.createObjectURL(zip);
    download.click();
    handoff.hidden = false;
    handoff.focus();
  } catch (error) {
    clearSubmission();
    errorLine.textContent = `ZIP を作成できませんでした。ファイルを選び直してください。${error.message}`;
  } finally {
    fields.disabled = false;
  }
});
fields.disabled = false;
