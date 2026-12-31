import { ARROW_UP, ARROW_DOWN } from "../assets/icons.js";

let DEFAULTSTATE = {
    //this is defined in background/index.js
};

let currentTab = null;

const STATE = {

    maxPixels: 100000,
    resolutionPercentFormatted: '',
    resolutionDetails: '',

    highlightColorShade: true,

    reduceUnmatchedOpacity: true,
    unmatchedOpacity: 50,
    unmatchedOpacityFormatted: '50%',
    disableUnmatchedOpacity: false,

    desaturateUnmatched: true,
    unmatchedSaturation: 50,
    unmatchedSaturationFormatted: '50%',
    disableUnmatchedSaturation: false,

    outlineMatched: true,
    outlineColor: '#000000',
    disableOutlineColor: false,

    colorTheme: 'Canvas',

    analyzerBackgroundMode: 'theme',
    analyzerBackground: '#888888',
    showCustomAnalyzerBackgroundPicker: false,

    popupGroups: [],
    showMatchQuality: false,
    showAlternativeShade: false,
    logTimings: false,

    useCompatMode: false,

    showShadePrefix: true,
    language: 'en',

    showContextMenu: true,
    contextMenuAction: 'menu',
    iconAction: 'menu',
    iconOpensMenu: true,
    iconStartsDirectly: false,

    highlightOptionsDisabled: false,

    pauseOnClick: true,

    colorShortcut: '',
    chartShortcut: '',


    VERSION: chrome.runtime.getManifest().version
}

function renderPopupButtons() {

    const target = document.querySelector('#popupButtons');
    target.innerHTML = '';

    for (let i = 0; i < STATE.popupGroups.length; i++) {
        const group = STATE.popupGroups[i];

        target.insertAdjacentHTML('beforeend', `
        <h3>${I18n.groupLabel(group)}</h3>
        <table class="table table-sm">
        <thead>
          <tr>
            <th class="w-100"></th>
            <th></th>
            <th></th>
          </tr>
        </thead>
        <tbody>

        </tbody>
      </table>
      `);

        if (group.name === 'Settings') {
            target.insertAdjacentHTML('beforeend', `
                <p class="small text-muted">${I18n.t('settingsHint')}</p>
            `);
        }

        const tbody = target.querySelectorAll('tbody')[i];

        const l = group.items.length;
        for (let j = 0; j < l; j++) {
            const item = group.items[j];
            tbody.insertAdjacentHTML('beforeend', `<tr data-group="${i}" data-index="${j}">
          <td>
          <div class="form-check">
            <input type="checkbox" class="form-check-input" ${item.show ? 'checked' : ''} data-bind-popup-property="${i},${j}" id="cb-${i}-${j}">
            <label class="form-check-label" for="cb-${i}-${j}">
                ${I18n.itemLabel(group, item)}
            </label>
          </div>
          
          </td>
          
          <td class="up-cell"></td>
          <td class="down-cell"></td>
        </tr>`);

            if (l === 1) {
                continue;
            }

            const upCell = tbody.querySelectorAll('.up-cell')[j];
            const downCell = tbody.querySelectorAll('.down-cell')[j];


            if (j > 0) {
                upCell.insertAdjacentHTML('beforeend', `<a href="#" class="move-button up">${ARROW_UP}</a>`);
            }

            if (j < l - 1) {
                downCell.insertAdjacentHTML('beforeend', `<a href="#" class="move-button down">${ARROW_DOWN}</a>`);
            }

        }

    }
}

const browserLanguage = ShadeTranslations.matchLanguage(chrome.i18n.getUILanguage());

function renderLanguages() {
    const select = document.querySelector('#languageSelect');
    ShadeTranslations.languages
        .map(language => [ShadeTranslations.languageName(language), language])
        .sort(([a], [b]) => a.localeCompare(b))
        .forEach(([name, language]) => select.add(new Option(name, language)));

    document.querySelector('#useBrowserLanguage').addEventListener('click', () => {
        STATE.language = browserLanguage;
        apply();
    });
}

/** load the texts of the selected language and render everything that contains texts */
async function translate() {
    const language = STATE.language;
    await I18n.load(language);

    if (language !== STATE.language) {
        // changed while loading
        return translate();
    }

    I18n.applyTo(document);
    document.querySelectorAll('[data-direct-action]').forEach(el => {
        el.textContent = I18n.t('actionDirect', { action: I18n.t(el.dataset.directAction) });
    });
    if (browserLanguage) {
        document.querySelector('#useBrowserLanguage').textContent = I18n.t('useBrowserLanguage', {
            language: ShadeTranslations.languageName(browserLanguage)
        });
    }
    renderPopupButtons();
    updateResolution();
    renderContent();
}

function updateResolution() {
    // firefox embeds the settings page, so its own size is not the viewport size there
    const embedded = chrome.runtime.getURL('').startsWith('moz-');
    const ratio = window.devicePixelRatio;
    const cssWidth = embedded ? screen.width : window.innerWidth;
    const cssHeight = embedded ? screen.height : window.innerHeight;
    const width = Math.round(cssWidth * ratio);
    const height = Math.round(cssHeight * ratio);
    const total = width * height;
    const pixels = Math.min(STATE.maxPixels, total);

    STATE.resolutionPercentFormatted = (pixels / total).toLocaleString(I18n.language, { style: 'percent', maximumSignificantDigits: 2 });
    // isolated so the numbers keep their order in right-to-left languages
    const size = `\u2066${cssWidth} × ${cssHeight} @ ${Math.round(ratio * 100)}% = ${width} × ${height}\u2069`;
    STATE.resolutionDetails = I18n.t('resolutionDetails', { pixels: pixels.toLocaleString(I18n.language), total: total.toLocaleString(I18n.language) })
        + ` (${I18n.t(embedded ? 'screen' : 'viewport')} ${size})`;
}

function renderContent() {
    document.querySelectorAll('[data-content-property]').forEach(el => {
        el.textContent = STATE[el.dataset.contentProperty];
    });
}

function apply() {
    document.querySelector('#useBrowserLanguage').classList.toggle('d-none', !browserLanguage || STATE.language === browserLanguage);

    if (STATE.language !== I18n.language) {
        translate();
    }

    updateResolution();
    STATE.highlightOptionsDisabled = !STATE.highlightColorShade;
    STATE.unmatchedOpacityFormatted = STATE.unmatchedOpacity + '%';
    STATE.unmatchedSaturationFormatted = STATE.unmatchedSaturation + '%';
    STATE.disableOutlineColor = !STATE.outlineMatched || STATE.highlightOptionsDisabled;
    STATE.disableUnmatchedOpacity = !STATE.reduceUnmatchedOpacity || STATE.highlightOptionsDisabled;
    STATE.disableUnmatchedSaturation = !STATE.desaturateUnmatched || STATE.highlightOptionsDisabled;

    STATE.iconOpensMenu = STATE.iconAction === 'menu';
    STATE.iconStartsDirectly = !STATE.iconOpensMenu;

    STATE.showCustomAnalyzerBackgroundPicker = STATE.analyzerBackgroundMode === 'custom';

    document.querySelector(`[name="colorTheme"][value="${STATE.colorTheme}"]`).setAttribute('checked', true);

    document.querySelector(`[name="analyzerBackgroundMode"][value="${STATE.analyzerBackgroundMode}"]`).setAttribute('checked', true);



    document.querySelectorAll('[data-bind-property]').forEach(el => {
        const property = el.dataset.bindProperty;

        if (el.type === 'checkbox') {
            el.checked = STATE[property];
        } else {
            el.value = STATE[property];
        }
    });

    renderContent();

    document.querySelectorAll('[data-disable-for-property]').forEach(el => {
        el.disabled = STATE[el.dataset.disableForProperty];
    });

    document.querySelectorAll('[data-show-for-property]').forEach(el => {
        const show = STATE[el.dataset.showForProperty];
        const className = el.dataset.displayClass ?? 'd-block';
        if (show) {
            el.classList.add(className);
            el.classList.remove('d-none')
        } else {
            el.classList.add('d-none');
            el.classList.remove(className)
        }

    });

    store();
}

async function store() {
    const state = Object.keys(DEFAULTSTATE).reduce((all, key) => {
        all[key] = STATE[key];
        return all;
    }, {});
    await chrome.storage.sync.set(state);
}

function changeTab(tab) {
    if (currentTab) {
        document.querySelector(`[data-target="${currentTab}"]`).classList.remove('active', 'bg-primary-subtle');
        document.querySelector(`[data-tab="${currentTab}"]`).classList.add('d-none');
    }
    currentTab = tab;
    document.querySelector(`[data-target="${currentTab}"]`).classList.add('active', 'bg-primary-subtle');
    document.querySelector(`[data-tab="${currentTab}"]`).classList.remove('d-none');
}

document.addEventListener('DOMContentLoaded', async () => {
    document.documentElement.setAttribute('data-bs-theme', window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');

    const settings = await chrome.storage.sync.get();
    for (const key in settings) {
        STATE[key] = settings[key];
    }

    DEFAULTSTATE = settings.defaultState;

    await translate();
    renderLanguages();

    document.addEventListener('click', e => {

        const t = e.target.closest('.move-button');
        if (t) {
            e.preventDefault();
            const tr = t.closest('tr');
            const group = parseInt(tr.dataset.group);
            const index = parseInt(tr.dataset.index);
            const direction = t.classList.contains('up') ? -1 : 1;

            const source = STATE.popupGroups[group].items[index];
            const target = STATE.popupGroups[group].items[index + direction];

            STATE.popupGroups[group].items[index] = target;
            STATE.popupGroups[group].items[index + direction] = source;

            renderPopupButtons();
            apply();
        }
    });

    ['change', 'input'].forEach(eventName => {
        document.addEventListener(eventName, e => {
            if ('bindPopupProperty' in e.target.dataset) {
                const group = parseInt(e.target.closest('tr').dataset.group);
                const index = parseInt(e.target.closest('tr').dataset.index);
                STATE.popupGroups[group].items[index].show = e.target.checked;
                apply();
                return;
            }


            const targetType = e.target.getAttribute('type');
            const property = targetType === 'radio' ? e.target.name : e.target.dataset.bindProperty;

            if (!property) {
                return;
            }

            const hint = e.target.dataset.typeHint;

            let value = targetType === 'checkbox' ? e.target.checked : e.target.value;

            if (hint === 'int') {
                value = parseInt(value, 10);
            }

            STATE[property] = value;
            apply();
        });
    });

    chrome.commands.getAll((commands) => {
        STATE.colorShortcut = commands.find((command) => command.name === 'color-helper')?.shortcut
        STATE.chartShortcut = commands.find((command) => command.name === 'chart-helper')?.shortcut
        apply();
    })

    apply();

    document.querySelector('#changeShortCuts').addEventListener('click', e => {
        e.preventDefault();
        chrome.tabs.create({ url: 'chrome://extensions/shortcuts' });
    })

    document.querySelector('#resetSettings').addEventListener('click', e => {
        e.preventDefault();
        Object.entries(DEFAULTSTATE).forEach(([key, value]) => {
            value = JSON.parse(JSON.stringify(value));
            STATE[key] = value;

        });

        apply();
    })

    window.addEventListener('resize', () => {
        updateResolution();
        renderContent();
    });

    if (!currentTab) {
        changeTab(document.querySelector('#verticalTabs a[data-target]').dataset.target);
    }

    document.querySelector('#verticalTabs').addEventListener('click', e => {
        e.preventDefault();
        if (e.target.dataset.target) {
            changeTab(e.target.dataset.target);
        }
    });

});
