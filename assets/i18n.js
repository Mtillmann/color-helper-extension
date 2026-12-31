// Interface texts. Classic script, used by the background, content script, popup and options page.
// The texts live in assets/locales/{language}.json, missing ones fall back to english.
(() => {
  const RTL_LANGUAGES = ['ar', 'fa', 'he', 'ur'];

  // items and groups of the popup menu by id
  const LABELS = {
    colors: 'colorsAndShades',
    settings: 'settings',
    selection: 'selection',
    dom: 'domElement',
    viewport: 'viewport'
  };

  let messages = {};

  async function fetchMessages(language) {
    try {
      const response = await fetch(chrome.runtime.getURL(`assets/locales/${language}.json`));
      return await response.json();
    } catch (e) {
      return {};
    }
  }

  const I18n = {
    language: null,
    dir: 'ltr',

    async load(language) {
      if (!ShadeTranslations.languages.includes(language)) {
        language = 'en';
      }

      const [english, translated] = await Promise.all([
        fetchMessages('en'),
        language === 'en' ? {} : fetchMessages(language)
      ]);

      messages = { ...english, ...translated };
      I18n.language = language;
      I18n.dir = RTL_LANGUAGES.includes(language) ? 'rtl' : 'ltr';
    },

    t(key, values = {}) {
      return (messages[key] ?? key).replace(/\{(\w+)\}/g, (match, name) => values[name] ?? match);
    },

    groupLabel(group) {
      return LABELS[group.id] ? I18n.t(LABELS[group.id]) : group.name;
    },

    itemLabel(group, item) {
      return LABELS[item.id] ? I18n.t(LABELS[item.id]) : item.action ?? I18n.groupLabel(group);
    },

    /** translate all elements with a data-i18n attribute */
    applyTo(document) {
      document.documentElement.lang = I18n.language;
      document.documentElement.dir = I18n.dir;
      document.querySelectorAll('[data-i18n]').forEach(el => {
        el.textContent = I18n.t(el.dataset.i18n);
      });
    }
  };

  globalThis.I18n = I18n;
})();
