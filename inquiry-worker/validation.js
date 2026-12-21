// Shared by the browser and the Worker. All server-side checks remain authoritative.
export function validateContact(raw) {
  let value = typeof raw === "string" ? raw.trim() : "";
  const fail = (error) => ({ error });
  if (!value) return fail("Укажите Telegram, email или телефон для ответа.");
  if (value.length > 254) return fail("Контакт слишком длинный. Проверьте ввод.");

  if (/^(?:https?:\/\/)?(?:www\.)?(?:t\.me|telegram\.me)\//i.test(value)) {
    const match = value.match(/^(?:https?:\/\/)?(?:www\.)?(?:t\.me|telegram\.me)\/([A-Za-z0-9_]+)\/?(?:\?[^\s]*)?$/i);
    if (!match) return fail("Укажите ссылку на профиль t.me/username или @username.");
    value = "@" + match[1];
  }
  if (value.startsWith("@")) return validateUsername(value.slice(1));
  if (value.includes("@")) {
    const parts = value.split("@");
    const [local, domain] = parts;
    if (parts.length !== 2 || !local || !domain || local.length > 64 ||
        !/^[A-Za-z0-9.!#$%&'*+/=?^_{|}~-]+$/.test(local) ||
        local.startsWith(".") || local.endsWith(".") || local.includes("..") ||
        !domain.split(".").every(label => /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?$/.test(label)) ||
        !/\.[A-Za-z]{2,63}$/.test(domain)) {
      return fail("Проверьте email. Пример: name@example.com, без пробелов и кириллицы.");
    }
    return { value: local + "@" + domain.toLowerCase(), type: "email" };
  }
  if (/^[+\d\s().-]+$/.test(value) && /\d/.test(value)) {
    let phone = value.replace(/[\s().-]/g, "");
    if (/^8\d{10}$/.test(phone)) phone = "+7" + phone.slice(1);
    else if (/^7\d{10}$/.test(phone)) phone = "+" + phone;
    else if (phone.startsWith("00")) phone = "+" + phone.slice(2);
    if (!/^\+[1-9]\d{6,14}$/.test(phone) ||
        (phone.startsWith("+7") && phone.length !== 12)) {
      return fail("Проверьте номер и код страны. Пример: +7 999 123-45-67.");
    }
    return { value: phone, type: "phone" };
  }
  return validateUsername(value);
}

function validateUsername(username) {
  if (!/^[A-Za-z0-9_]{5,32}$/.test(username)) {
    return { error: "Для Telegram используйте 5–32 латинские буквы, цифры или _. Пример: @username." };
  }
  return { value: "@" + username, type: "telegram" };
}

export function validateInquiry(data) {
  const errors = {};
  const name = typeof data?.name === "string" ? data.name.trim() : "";
  const message = typeof data?.message === "string" ? data.message.trim() : "";
  if (!name) errors.name = "Укажите, как к вам обращаться.";
  else if (name.length > 80 || /[\u0000-\u001f\u007f]/.test(name)) {
    errors.name = "Имя должно содержать до 80 символов без переносов строк.";
  }
  if (!message) errors.message = "Напишите ваш вопрос.";
  else if (message.length > 2000) errors.message = "Сократите вопрос до 2000 символов.";
  const contact = validateContact(data?.contact);
  if (contact.error) errors.contact = contact.error;
  return { errors, value: { name, message, contact: contact.value, contactType: contact.type } };
}
