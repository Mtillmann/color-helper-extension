// Translations of the color shades. Classic script, used by the content script and the options page.
//
// Each language: [base shades (order of BASE_SHADES), light pattern, dark pattern, exceptions]
// Only the displayed text is translated, internally the shades keep their english names.
(() => {
  const BASE_SHADES = ['Black', 'White', 'Grey', 'Red', 'Orange', 'Brown', 'Yellow', 'Green', 'Cyan', 'Blue', 'Violet', 'Purple', 'Magenta', 'Pink'];

  const LANGUAGES = {
    // Europe
    en: null,
    de: ['schwarz|weiß|grau|rot|orange|braun|gelb|grün|türkis|blau|violett|lila|magenta|rosa', 'hell{}', 'dunkel{}'],
    fr: ['noir|blanc|gris|rouge|orange|marron|jaune|vert|cyan|bleu|violet|pourpre|magenta|rose', '{} clair', '{} foncé'],
    es: ['negro|blanco|gris|rojo|naranja|marrón|amarillo|verde|cian|azul|violeta|morado|magenta|rosa', '{} claro', '{} oscuro'],
    ca: ['negre|blanc|gris|vermell|taronja|marró|groc|verd|cian|blau|violeta|porpra|magenta|rosa', '{} clar', '{} fosc'],
    'pt-PT': ['preto|branco|cinzento|vermelho|laranja|castanho|amarelo|verde|ciano|azul|violeta|roxo|magenta|cor-de-rosa', '{} claro', '{} escuro'],
    it: ['nero|bianco|grigio|rosso|arancione|marrone|giallo|verde|ciano|blu|viola|porpora|magenta|rosa', '{} chiaro', '{} scuro', { 'Light Blue': 'azzurro' }],
    nl: ['zwart|wit|grijs|rood|oranje|bruin|geel|groen|cyaan|blauw|violet|paars|magenta|roze', 'licht{}', 'donker{}'],
    da: ['sort|hvid|grå|rød|orange|brun|gul|grøn|cyan|blå|violet|lilla|magenta|pink', 'lyse{}', 'mørke{}', { 'Light Red': 'lys rød', 'Light Pink': 'lyserød' }],
    sv: ['svart|vit|grå|röd|orange|brun|gul|grön|cyan|blå|violett|lila|magenta|rosa', 'ljus{}', 'mörk{}'],
    nb: ['svart|hvit|grå|rød|oransje|brun|gul|grønn|cyan|blå|fiolett|lilla|magenta|rosa', 'lyse{}', 'mørke{}', { 'Light Red': 'lys rød' }],
    fi: ['musta|valkoinen|harmaa|punainen|oranssi|ruskea|keltainen|vihreä|syaani|sininen|violetti|purppura|magenta|pinkki', 'vaalean{}', 'tumman{}', { 'Light Red': 'vaalea punainen' }],
    et: ['must|valge|hall|punane|oranž|pruun|kollane|roheline|tsüaan|sinine|violetne|lilla|magenta|roosa', 'hele{}', 'tume{}'],
    lv: ['melns|balts|pelēks|sarkans|oranžs|brūns|dzeltens|zaļš|ciāns|zils|violets|purpura|madženta|rozā', 'gaiši {}', 'tumši {}'],
    lt: ['juoda|balta|pilka|raudona|oranžinė|ruda|geltona|žalia|žydra|mėlyna|violetinė|purpurinė|magenta|rožinė', 'šviesiai {}', 'tamsiai {}'],
    pl: ['czarny|biały|szary|czerwony|pomarańczowy|brązowy|żółty|zielony|cyjanowy|niebieski|fioletowy|purpurowy|magenta|różowy', 'jasno{}', 'ciemno{}', { 'Light Magenta': 'jasna magenta', 'Dark Magenta': 'ciemna magenta' }],
    cs: ['černá|bílá|šedá|červená|oranžová|hnědá|žlutá|zelená|azurová|modrá|fialová|purpurová|magenta|růžová', 'světle {}', 'tmavě {}', { 'Light Magenta': 'světlá magenta', 'Dark Magenta': 'tmavá magenta' }],
    sk: ['čierna|biela|sivá|červená|oranžová|hnedá|žltá|zelená|azúrová|modrá|fialová|purpurová|magenta|ružová', 'svetlo{}', 'tmavo{}', { 'Light Magenta': 'svetlá magenta', 'Dark Magenta': 'tmavá magenta' }],
    sl: ['črna|bela|siva|rdeča|oranžna|rjava|rumena|zelena|cian|modra|vijolična|škrlatna|magenta|rožnata', 'svetlo {}', 'temno {}'],
    hr: ['crna|bijela|siva|crvena|narančasta|smeđa|žuta|zelena|cijan|plava|ljubičasta|purpurna|magenta|ružičasta', 'svijetlo{}', 'tamno{}', { 'Light Cyan': 'svijetli cijan', 'Dark Cyan': 'tamni cijan', 'Light Magenta': 'svijetla magenta', 'Dark Magenta': 'tamna magenta' }],
    sr: ['црна|бела|сива|црвена|наранџаста|браон|жута|зелена|цијан|плава|љубичаста|пурпурна|магента|розе', 'светло{}', 'тамно{}', { 'Light Cyan': 'светли цијан', 'Dark Cyan': 'тамни цијан', 'Light Magenta': 'светла магента', 'Dark Magenta': 'тамна магента' }],
    hu: ['fekete|fehér|szürke|piros|narancssárga|barna|sárga|zöld|cián|kék|ibolya|lila|magenta|rózsaszín', 'világos{}', 'sötét{}', { 'Dark Red': 'sötétvörös' }],
    ro: ['negru|alb|gri|roșu|portocaliu|maro|galben|verde|cyan|albastru|violet|mov|magenta|roz', '{} deschis', '{} închis'],
    bg: ['черно|бяло|сиво|червено|оранжево|кафяво|жълто|зелено|циан|синьо|виолетово|лилаво|магента|розово', 'светло{}', 'тъмно{}', { 'Light Cyan': 'светъл циан', 'Dark Cyan': 'тъмен циан', 'Light Magenta': 'светла магента', 'Dark Magenta': 'тъмна магента' }],
    el: ['μαύρο|λευκό|γκρι|κόκκινο|πορτοκαλί|καφέ|κίτρινο|πράσινο|κυανό|μπλε|βιολετί|μωβ|ματζέντα|ροζ', 'ανοιχτό {}', 'σκούρο {}', { 'Light Blue': 'γαλάζιο' }],
    uk: ['чорний|білий|сірий|червоний|помаранчевий|коричневий|жовтий|зелений|бірюзовий|синій|фіолетовий|пурпуровий|маджента|рожевий', 'світло-{}', 'темно-{}', { 'Light Blue': 'блакитний', 'Light Magenta': 'світла маджента', 'Dark Magenta': 'темна маджента' }],
    ru: ['чёрный|белый|серый|красный|оранжевый|коричневый|жёлтый|зелёный|бирюзовый|синий|фиолетовый|пурпурный|маджента|розовый', 'светло-{}', 'тёмно-{}', { 'Light Blue': 'голубой', 'Light Magenta': 'светлая маджента', 'Dark Magenta': 'тёмная маджента' }],
    tr: ['siyah|beyaz|gri|kırmızı|turuncu|kahverengi|sarı|yeşil|camgöbeği|mavi|menekşe|mor|macenta|pembe', 'açık {}', 'koyu {}'],
    is: ['svartur|hvítur|grár|rauður|appelsínugulur|brúnn|gulur|grænn|blágrænn|blár|fjólublár|fjólublár|blárauður|bleikur', 'ljós{}', 'dökk{}'],

    // Asia
    'zh-CN': ['黑色|白色|灰色|红色|橙色|棕色|黄色|绿色|青色|蓝色|紫罗兰色|紫色|品红色|粉色', '浅{}', '深{}'],
    'zh-TW': ['黑色|白色|灰色|紅色|橙色|棕色|黃色|綠色|青色|藍色|紫羅蘭色|紫色|洋紅色|粉紅色', '淺{}', '深{}'],
    ja: ['黒|白|灰色|赤|オレンジ|茶色|黄色|緑|シアン|青|すみれ色|紫|マゼンタ|ピンク', '明るい{}', '暗い{}', { 'Light Blue': '水色' }],
    ko: ['검은색|흰색|회색|빨간색|주황색|갈색|노란색|초록색|청록색|파란색|바이올렛|보라색|자홍색|분홍색', '밝은 {}', '어두운 {}', { 'Light Blue': '하늘색' }],
    hi: ['काला|सफ़ेद|स्लेटी|लाल|नारंगी|भूरा|पीला|हरा|सियान|नीला|बैंगनी|जामुनी|मैजेंटा|गुलाबी', 'हल्का {}', 'गहरा {}'],
    bn: ['কালো|সাদা|ধূসর|লাল|কমলা|বাদামি|হলুদ|সবুজ|সায়ান|নীল|বেগুনি|রক্তবেগুনি|ম্যাজেন্টা|গোলাপি', 'হালকা {}', 'গাঢ় {}'],
    ta: ['கருப்பு|வெள்ளை|சாம்பல்|சிவப்பு|ஆரஞ்சு|பழுப்பு|மஞ்சள்|பச்சை|சியான்|நீலம்|கத்தரிப்பூ|ஊதா|மெஜந்தா|இளஞ்சிவப்பு', 'வெளிர் {}', 'அடர் {}'],
    ur: ['سیاہ|سفید|سرمئی|سرخ|نارنجی|بھورا|پیلا|سبز|فیروزی|نیلا|بنفشی|جامنی|میجنٹا|گلابی', 'ہلکا {}', 'گہرا {}'],
    id: ['hitam|putih|abu-abu|merah|oranye|cokelat|kuning|hijau|sian|biru|violet|ungu|magenta|merah jambu', '{} muda', '{} tua', { 'Light Red': 'merah terang' }],
    vi: ['đen|trắng|xám|đỏ|cam|nâu|vàng|xanh lá|xanh lơ|xanh dương|tím|tía|cánh sen|hồng', '{} nhạt', '{} đậm'],
    th: ['สีดำ|สีขาว|สีเทา|สีแดง|สีส้ม|สีน้ำตาล|สีเหลือง|สีเขียว|สีฟ้าอมเขียว|สีน้ำเงิน|สีม่วงน้ำเงิน|สีม่วง|สีบานเย็น|สีชมพู', '{}อ่อน', '{}เข้ม', { 'Light Blue': 'สีฟ้า' }],
    ar: ['أسود|أبيض|رمادي|أحمر|برتقالي|بني|أصفر|أخضر|سماوي|أزرق|بنفسجي|أرجواني|ماجنتا|وردي', '{} فاتح', '{} داكن'],
    he: ['שחור|לבן|אפור|אדום|כתום|חום|צהוב|ירוק|ציאן|כחול|סגול|סגול|מג\'נטה|ורוד', '{} בהיר', '{} כהה', { 'Light Blue': 'תכלת' }],
    fa: ['سیاه|سفید|خاکستری|قرمز|نارنجی|قهوه‌ای|زرد|سبز|فیروزه‌ای|آبی|بنفش|ارغوانی|سرخابی|صورتی', '{} روشن', '{} تیره'],

    // Africa
    sw: ['nyeusi|nyeupe|kijivu|nyekundu|machungwa|kahawia|njano|kijani|siani|bluu|urujuani|zambarau|magenta|waridi', '{} isiyokolea', '{} iliyokolea', { 'Light Blue': 'samawati' }],
    am: ['ጥቁር|ነጭ|ግራጫ|ቀይ|ብርቱካናማ|ቡናማ|ቢጫ|አረንጓዴ|ሲያን|ሰማያዊ|ቫዮሌት|ሐምራዊ|ማጀንታ|ሮዝ', 'ፈዛዛ {}', 'ጥቁር {}'],

    // Americas
    'pt-BR': ['preto|branco|cinza|vermelho|laranja|marrom|amarelo|verde|ciano|azul|violeta|roxo|magenta|rosa', '{} claro', '{} escuro']
  };

  function capitalize(text, language) {
    const [first, ...rest] = text;
    return (language === 'tr' ? first.toLocaleUpperCase('tr') : first.toUpperCase()) + rest.join('');
  }

  /** translate an english shade name, returns the english name if there is no translation */
  function translate(shade, language) {
    const entry = LANGUAGES[language];
    if (!entry) {
      return shade;
    }

    const [bases, light, dark, exceptions = {}] = entry;
    const [, prefix, base] = shade.match(/^(?:(Light|Dark) )?(.+)$/);
    const word = bases.split('|')[BASE_SHADES.indexOf(base)];
    if (!word) {
      return shade;
    }

    const pattern = { Light: light, Dark: dark }[prefix] ?? '{}';
    return capitalize(exceptions[shade] ?? pattern.replace('{}', word), language);
  }

  /** find the supported language for a browser language tag, e.g. de-AT => de */
  function matchLanguage(tag) {
    const { language, script, region } = new Intl.Locale(tag);

    if (language === 'zh') {
      return script === 'Hant' || (!script && ['TW', 'HK', 'MO'].includes(region)) ? 'zh-TW' : 'zh-CN';
    }
    if (language === 'pt') {
      return region === 'BR' || !region ? 'pt-BR' : 'pt-PT';
    }
    if (language === 'no' || language === 'nn') {
      return 'nb';
    }
    return language in LANGUAGES ? language : null;
  }

  /** name of the language in the language itself */
  function languageName(language) {
    return capitalize(new Intl.DisplayNames([language], { type: 'language' }).of(language), language);
  }

  globalThis.ShadeTranslations = { languages: Object.keys(LANGUAGES), translate, matchLanguage, languageName };
})();
