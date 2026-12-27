"use strict";

// Match full words, never Vietnamese-looking substrings of English words.
// Longest phrases win. Single ambiguous syllables cannot trigger a finding.
const phrases = {
  "ma khach hang": "customer id", "ten khach hang": "customer name",
  "khach hang": "customer", "khach hang moi": "new customer",
  "ma don hang": "order id", "don hang": "order", "chi tiet don hang": "order details",
  "danh sach don hang": "orders", "trang thai don hang": "order status",
  "ma san pham": "product id", "ten san pham": "product name", "san pham": "product",
  "danh sach san pham": "products", "gia san pham": "product price",
  "so luong": "quantity", "don gia": "unit price", "tong so tien": "total amount",
  "tong tien": "total amount", "so tien": "amount", "thanh tien": "line total",
  "xu ly thanh toan": "process payment", "thanh toan": "payment", "hoa don": "invoice",
  "ma hoa don": "invoice id", "giao dich": "transaction", "ma giao dich": "transaction id",
  "gio hang": "cart", "giam gia": "discount", "ton kho": "inventory", "kho hang": "warehouse",
  "ma nguoi dung": "user id", "ten nguoi dung": "user name", "nguoi dung": "user",
  "tai khoan": "account", "mat khau": "password", "ten dang nhap": "username",
  "dang nhap": "login", "dang xuat": "logout", "dang ky": "registration",
  "phan quyen": "authorization", "ho ten": "full name", "ho va ten": "full name",
  "so dien thoai": "phone number", "dien thoai": "phone", "dia chi": "address",
  "ngay sinh": "birth date", "gioi tinh": "gender", "nhan vien": "employee",
  "ma nhan vien": "employee id", "ten nhan vien": "employee name", "phong ban": "department",
  "cua hang": "store", "ma cua hang": "store id", "chi nhanh": "branch",
  "cong ty": "company", "doi tac": "partner", "nha cung cap": "supplier",
  "thoi gian cho thanh toan": "payment timeout", "thoi gian cho": "timeout",
  "thoi gian": "time", "ngay tao": "created at", "ngay cap nhat": "updated at",
  "ngay bat dau": "start date", "ngay ket thuc": "end date", "hien tai": "current",
  "bat dau": "start", "ket thuc": "end", "trang thai": "status", "loai hinh": "type",
  "lay danh sach": "list", "danh sach": "list", "danh muc": "category",
  "tim kiem": "search", "kiem tra": "validate", "xu ly": "process", "cap nhat": "update",
  "tao moi": "create", "them moi": "add", "chi tiet": "details", "thong tin": "info",
  "du lieu": "data", "ket qua": "result", "tra ve": "return value", "thanh cong": "success",
  "that bai": "failure", "ma loi": "error code", "thong bao": "notification",
  "noi dung": "content", "hien thi": "display", "tieu de": "title", "mo ta": "description",
  "cau hinh": "config", "co so du lieu": "database", "ket noi": "connection",
  "chuoi ket noi": "connection string", "duong dan": "path", "may chu": "server",
  "khoa bi mat": "secret key", "khoa api": "api key", "so lan thu lai": "retry count",
  "so lan": "count", "toi da": "maximum", "mac dinh": "default", "he thong": "system",
  "so trang": "page number", "kich thuoc": "size", "bao cao": "report",
  "dat ban": "reservation", "dat hang": "place order", "ghi chu": "notes",
};
const verbs = new Map(Object.entries({
  lay:"get", tim:"find", tao:"create", them:"add", sua:"edit", xoa:"delete",
  luu:"save", tinh:"calculate", dem:"count", doc:"read", gui:"send", huy:"cancel",
  theo:"by", tat:"disable", bat:"enable", cho:"for", moi:"new", ma:"id", ten:"name",
}));
const dictionary = new Map(Object.entries(phrases));
const joined = new Map([...dictionary].map(([key, value]) => [key.replaceAll(" ", ""), value]));
const maxLength = Math.max(...[...dictionary.keys()].map(k => k.split(" ").length));
const capitalize = word => word[0].toUpperCase() + word.slice(1);

function suggest(identifier) {
  const words = identifier.replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/([A-Z])([A-Z][a-z])/g, "$1 $2").toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  let matched = false;
  const result = [];
  for (let i = 0; i < words.length;) {
    let length = Math.min(maxLength, words.length - i);
    while (length > 1 && !dictionary.has(words.slice(i, i + length).join(" "))) length--;
    const translation = length > 1 ? dictionary.get(words.slice(i, i + length).join(" ")) : joined.get(words[i]);
    if (translation) matched = true;
    result.push(...(translation || verbs.get(words[i]) || words[i]).split(" "));
    i += length;
  }
  if (!matched) return null;
  const prefix = identifier.match(/^[_$]*/)[0];
  const name = identifier.slice(prefix.length);
  if (name === name.toUpperCase()) return prefix + result.join("_").toUpperCase();
  const separator = ["_", "-", "."].find(c => name.includes(c));
  if (separator) return prefix + result.join(separator);
  return prefix + result.map((w, i) => i || /^[A-Z]/.test(name) ? capitalize(w) : w).join("");
}
module.exports = { suggest };
