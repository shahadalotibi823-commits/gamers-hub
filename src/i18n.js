// اللغة: عربي (RTL) أو English (LTR)
// الاختيار ينحفظ في المتصفح، وكل نص في الموقع مكتوب كذا: tr("عربي", "English")
const KEY = "gamers-hub-lang";

function readLang() {
  try {
    return localStorage.getItem(KEY) === "en" ? "en" : "ar";
  } catch {
    return "ar";
  }
}

export const lang = readLang();
export const isEn = lang === "en";

// اتجاه الصفحة كاملة
document.documentElement.lang = lang;
document.documentElement.dir = isEn ? "ltr" : "rtl";

export function tr(ar, en) {
  return isEn ? en : ar;
}

// يحفظ اللغة الجديدة ويعيد تحميل الصفحة عشان كل النصوص تتحدث
export function setLang(next) {
  try {
    localStorage.setItem(KEY, next);
  } catch {
    /* المتصفح ما يسمح بالحفظ */
  }
  window.location.reload();
}

// تنسيق التواريخ حسب اللغة
export const locale = isEn ? "en-GB" : "ar-SA-u-ca-gregory-nu-latn";

// المدن: القيمة المحفوظة في قاعدة البيانات عربي دايمًا، والعرض حسب اللغة
export const CITIES = [
  ["الرياض", "Riyadh"],
  ["جدة", "Jeddah"],
  ["مكة", "Makkah"],
  ["المدينة", "Madinah"],
  ["الدمام", "Dammam"],
  ["الخبر", "Khobar"],
  ["الطائف", "Taif"],
  ["أبها", "Abha"],
  ["تبوك", "Tabuk"],
  ["القصيم", "Qassim"],
  ["حائل", "Hail"],
  ["جازان", "Jazan"],
  ["نجران", "Najran"],
  ["الأحساء", "Al-Ahsa"],
  ["أخرى", "Other"],
];

export function cityLabel(city) {
  if (!isEn || !city) return city;
  return CITIES.find(([ar]) => ar === city)?.[1] || city;
}

// نظام المباريات محفوظ بالعربي (مثل "Bo3 · النهائي Bo5")
export function formatLabel(format) {
  return isEn && format ? format.replace("النهائي", "Final") : format;
}
