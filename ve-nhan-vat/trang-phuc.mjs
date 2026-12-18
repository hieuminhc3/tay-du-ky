/**
 * Kiểu trang phục của nhân vật Tây Du Ký cho lớp hoa văn áo (costume-details.mjs của skill).
 * Nạp qua "characters.renderers" trong video-project.json.
 */
export const costumeStyles = {
  // Warriors / Armored deities & demon generals
  "ton-ngo-khong": "armor",
  "nhi-lang-than": "armor",
  "na-tra": "armor",
  "ly-thien-vuong": "armor",
  "vuong-linh-quan": "armor",
  "cu-linh-than": "armor",
  "hoa-duc-tinh-quan": "armor",
  "thuy-duc-tinh-quan": "armor",
  "trau-xanh": "armor",
  "su-tu-xanh": "armor",
  "voi-trang": "armor",
  "dai-bang": "armor",
  "kim-mao-hong": "armor",
  "gau-den": "armor",

  // Imperial / Court robes
  "ngoc-hoang": "imperial",
  "dong-hai-long-vuong": "imperial",
  "diem-vuong": "imperial",

  // Buddhist / Bodhisattva / Monks
  "duong-tang": "buddhist",
  "quan-am-bo-tat": "buddhist",
  "phat-to-nhu-lai": "buddhist",
  "phat-di-lac": "buddhist",
  "van-thu-bo-tat": "buddhist",
  "pho-hien-bo-tat": "buddhist",
  "la-han": "buddhist",
  "sa-tang": "buddhist",
  "hoang-mi-dai-vuong": "buddhist",

  // Daoist / Immortals / Sages
  "thai-thuong-lao-quan": "daoist",
  "bo-de-to-su": "daoist",
  "thai-at-thien-ton": "daoist",
  "ho-luc-dai-tien": "daoist",
  "loc-luc-dai-tien": "daoist",
  "duong-luc-dai-tien": "daoist",

  // Celestial silk / Ladies
  "hang-nga": "silk",
  "bach-cot-tinh": "silk",
  "tho-ngoc": "silk",
  "chuot-dia-dung": "silk",

  // Folk / Unique
  "tru-bat-gioi": "folk",
  "ten-cuop": "folk",
  "hong-hai-nhi": "armor-light",
  "su-tu-chin-dau": "imperial"
};

// Bỏ bớt chi tiết hoa văn cho nhân vật có trang phục đặc trưng
export const costumeSkip = {
  "ton-ngo-khong": ["armor-scales", "waist-sash"], // giữ váy da hổ dễ nhận ra
  "gau-den": ["armor-scales", "chest-mirror"],     // đã có dải chéo ngực
  "phat-di-lac": ["kasaya-seams"]
};
