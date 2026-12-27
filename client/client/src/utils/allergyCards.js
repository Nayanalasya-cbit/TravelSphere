// Fixed sentences instead of an AI translation, so everyone sees the same reviewed text.
// NOT YET CHECKED BY NATIVE SPEAKERS. The card says so. When someone has checked a language,
// add checked: true to it and the warning disappears for that language.
export const ALLERGENS = [
  { key: "peanuts", label: "Peanuts", sign: "🥜" },
  { key: "nuts", label: "Tree nuts", sign: "🌰" },
  { key: "dairy", label: "Milk and dairy", sign: "🥛" },
  { key: "eggs", label: "Eggs", sign: "🥚" },
  { key: "gluten", label: "Wheat and gluten", sign: "🌾" },
  { key: "fish", label: "Fish", sign: "🐟" },
  { key: "shellfish", label: "Shellfish", sign: "🦐" },
  { key: "soy", label: "Soy", sign: "🫘" },
  { key: "sesame", label: "Sesame", sign: "⚪" },
];

// names: in the same order as ALLERGENS
const card = (language, intro, question, names) => ({ language, intro, question, names });

export const CARDS = {
  en: card(
    "English",
    "I have a serious food allergy. I must not eat:",
    "Does this dish contain any of these, even a little? Please ask the kitchen.",
    ALLERGENS.map(({ label }) => label)
  ),
  de: card(
    "German",
    "Ich habe eine schwere Lebensmittelallergie. Ich darf Folgendes nicht essen:",
    "Enthält dieses Gericht etwas davon, auch nur in kleinen Mengen? Bitte fragen Sie in der Küche nach.",
    ["Erdnüsse", "Nüsse", "Milch und Milchprodukte", "Eier", "Weizen und Gluten", "Fisch", "Krebs- und Weichtiere", "Soja", "Sesam"]
  ),
  es: card(
    "Spanish",
    "Tengo una alergia alimentaria grave. No puedo comer:",
    "¿Este plato contiene algo de esto, aunque sea en pequeña cantidad? Por favor, pregunte en la cocina.",
    ["Cacahuetes (maní)", "Frutos secos", "Leche y lácteos", "Huevos", "Trigo y gluten", "Pescado", "Mariscos", "Soja", "Sésamo"]
  ),
  fr: card(
    "French",
    "J'ai une allergie alimentaire grave. Je ne dois pas manger :",
    "Ce plat en contient-il, même en petite quantité ? Merci de demander à la cuisine.",
    ["Cacahuètes", "Fruits à coque", "Lait et produits laitiers", "Œufs", "Blé et gluten", "Poisson", "Crustacés et mollusques", "Soja", "Sésame"]
  ),
  hi: card(
    "Hindi",
    "मुझे खाने की गंभीर एलर्जी है। मुझे ये चीज़ें नहीं खानी हैं:",
    "क्या इस खाने में इनमें से कुछ भी है, थोड़ा सा भी? कृपया रसोई में पूछ लीजिए।",
    ["मूंगफली", "मेवे (काजू, बादाम, अखरोट)", "दूध और दूध से बनी चीज़ें", "अंडे", "गेहूं और ग्लूटेन", "मछली", "झींगा, केकड़ा", "सोया", "तिल"]
  ),
  id: card(
    "Indonesian",
    "Saya punya alergi makanan yang parah. Saya tidak boleh makan:",
    "Apakah hidangan ini mengandung bahan tersebut, walaupun sedikit? Tolong tanyakan ke dapur.",
    ["Kacang tanah", "Kacang pohon (mete, almond)", "Susu dan produk susu", "Telur", "Gandum dan gluten", "Ikan", "Udang, kepiting, kerang", "Kedelai", "Wijen"]
  ),
  it: card(
    "Italian",
    "Ho una grave allergia alimentare. Non posso mangiare:",
    "Questo piatto ne contiene, anche in piccole quantità? Per favore, chieda in cucina.",
    ["Arachidi", "Frutta a guscio", "Latte e latticini", "Uova", "Grano e glutine", "Pesce", "Crostacei e molluschi", "Soia", "Sesamo"]
  ),
  ja: card(
    "Japanese",
    "私は重い食物アレルギーがあります。次のものは食べられません：",
    "この料理に、少しでも入っていますか？厨房に確認してください。",
    ["ピーナッツ（落花生）", "ナッツ類", "牛乳・乳製品", "卵", "小麦・グルテン", "魚", "えび・かに・貝類", "大豆", "ごま"]
  ),
  ko: card(
    "Korean",
    "저는 심한 음식 알레르기가 있습니다. 다음 음식을 먹으면 안 됩니다:",
    "이 요리에 조금이라도 들어 있나요? 주방에 확인해 주세요.",
    ["땅콩", "견과류", "우유와 유제품", "계란", "밀과 글루텐", "생선", "새우, 게, 조개류", "콩(대두)", "참깨"]
  ),
  nl: card(
    "Dutch",
    "Ik heb een ernstige voedselallergie. Ik mag het volgende niet eten:",
    "Zit er iets hiervan in dit gerecht, ook al is het maar een beetje? Vraag het alstublieft na in de keuken.",
    ["Pinda's", "Noten", "Melk en zuivel", "Eieren", "Tarwe en gluten", "Vis", "Schaal- en schelpdieren", "Soja", "Sesam"]
  ),
  pt: card(
    "Portuguese",
    "Tenho uma alergia alimentar grave. Não posso comer:",
    "Este prato contém algum destes ingredientes, mesmo em pequena quantidade? Por favor, pergunte na cozinha.",
    ["Amendoim", "Frutos de casca rija (nozes, castanhas)", "Leite e laticínios", "Ovos", "Trigo e glúten", "Peixe", "Marisco", "Soja", "Sésamo (gergelim)"]
  ),
  te: card(
    "Telugu",
    "నాకు తీవ్రమైన ఆహార అలర్జీ ఉంది. నేను ఇవి తినకూడదు:",
    "ఈ వంటకంలో వీటిలో ఏదైనా, కొంచెమైనా ఉందా? దయచేసి వంటగదిలో అడగండి.",
    ["వేరుశనగలు (పల్లీలు)", "జీడిపప్పు, బాదం వంటి గింజలు", "పాలు, పాల పదార్థాలు", "గుడ్లు", "గోధుమలు, గ్లూటెన్", "చేపలు", "రొయ్యలు, పీతలు", "సోయా", "నువ్వులు"]
  ),
  th: card(
    "Thai",
    "ฉันแพ้อาหารอย่างรุนแรง ฉันกินสิ่งต่อไปนี้ไม่ได้:",
    "อาหารจานนี้มีส่วนผสมเหล่านี้แม้เพียงเล็กน้อยหรือไม่ กรุณาสอบถามในครัว",
    ["ถั่วลิสง", "ถั่วเปลือกแข็ง (อัลมอนด์ เม็ดมะม่วงหิมพานต์)", "นมและผลิตภัณฑ์จากนม", "ไข่", "ข้าวสาลีและกลูเตน", "ปลา", "กุ้ง ปู หอย", "ถั่วเหลือง", "งา"]
  ),
  tr: card(
    "Turkish",
    "Ciddi bir gıda alerjim var. Şunları yiyemem:",
    "Bu yemekte bunlardan az miktarda bile var mı? Lütfen mutfağa sorun.",
    ["Yer fıstığı", "Kuruyemiş (fındık, ceviz, badem)", "Süt ve süt ürünleri", "Yumurta", "Buğday ve gluten", "Balık", "Karides, yengeç, midye", "Soya", "Susam"]
  ),
  vi: card(
    "Vietnamese",
    "Tôi bị dị ứng thực phẩm nghiêm trọng. Tôi không được ăn:",
    "Món này có chứa những thứ này không, dù chỉ một chút? Xin vui lòng hỏi nhà bếp.",
    ["Đậu phộng (lạc)", "Các loại hạt (hạt điều, hạnh nhân)", "Sữa và sản phẩm từ sữa", "Trứng", "Lúa mì và gluten", "Cá", "Tôm, cua, sò", "Đậu nành", "Mè (vừng)"]
  ),
  zh: card(
    "Chinese (simplified)",
    "我有严重的食物过敏，不能吃以下食物：",
    "这道菜里有没有这些成分，哪怕只有一点点？请向厨房确认。",
    ["花生", "坚果", "牛奶和奶制品", "鸡蛋", "小麦和麸质", "鱼", "虾、蟹、贝类", "大豆", "芝麻"]
  ),
};
