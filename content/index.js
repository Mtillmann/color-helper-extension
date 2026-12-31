
let settings;
let LOG_TIMINGS = false;
let CHARTDOWNSAMPLE = 1;
let selectionOverlay = null;
let SELECTION = {
  x: 0,
  y: 0,
  w: 0,
  h: 0,
};
let ANALYZE_OPTIONS = {
  action: 'selection'
};
let SELECTION_START = {
  x: 0,
  y: 0,
};

//firefox has no window object in content scripts
const $FloatingUIDOM = window?.FloatingUIDOM ?? globalThis?.FloatingUIDOM;

//SVG icons are apparently not rendered in chrome...
const copyIcon = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABgAAAAYCAYAAADgdz34AAAACXBIWXMAAA7DAAAOwwHHb6hkAAAAGXRFWHRTb2Z0d2FyZQB3d3cuaW5rc2NhcGUub3Jnm+48GgAAAIFJREFUSIntlWEKgCAMRp9dIzpQHcST7x7rT0EMyY2av/xABJ174xvMoqpkaknN7gAcgADqWALsNkHpWCTAGihYgC0CuC+LI3kzdngPbj/TAL9rAiZgAvoAuXbPNH3GuwG19eilmGoP7TSNTE+Xhvcg4rlr8lpAxHOXej/aZ6X34AQO5Tvj/Jzy8QAAAABJRU5ErkJggg==';

//const lookup = new Lookup();
const MIN_PIXELS = 20000;

let shadeLookup;
let colorLookup;

function componentToHex(c) {
  const hex = c.toString(16);
  return hex.length == 1 ? "0" + hex : hex;
}

function rgbToHex(r, g, b) {
  return "#" + componentToHex(r) + componentToHex(g) + componentToHex(b);
}

function applySelection(x, y, w, h) {
  SELECTION.x = x;
  SELECTION.y = y;
  SELECTION.w = w;
  SELECTION.h = h;

  selectionOverlay.style.setProperty('--x', SELECTION.x + 'px');
  selectionOverlay.style.setProperty('--y', SELECTION.y + 'px');
  selectionOverlay.style.setProperty('--w', SELECTION.w + 'px');
  selectionOverlay.style.setProperty('--h', SELECTION.h + 'px');
}

function template() {

  const classes = ['loading'];
  const styles = [
    `--w: ${SELECTION.w}px`,
    `--h: ${SELECTION.h}px`,
    `--x: ${SELECTION.x}px`,
    `--y: ${SELECTION.y}px`,
  ];


  if (settings.highlightColorShade) {
    classes.push('highlight-color-shade');
  }

  if (settings.reduceUnmatchedOpacity) {
    classes.push('reduce-unmatched-opacity');
    styles.push(`--unmatched-opacity: ${settings.unmatchedOpacity / 100}`);
  }

  if (settings.desaturateUnmatched) {
    classes.push('desaturate-unmatched');
    styles.push(`--unmatched-saturation: saturate(${settings.unmatchedSaturation}%)`);
  }

  if (settings.outlineMatched) {
    classes.push('outline-matched');
    styles.push(`--outline-color: ${settings.outlineColor}`);
  }

  if (settings.pauseOnClick) {
    classes.push('pause-on-click');
  }

  if (settings.analyzerBackgroundMode !== 'theme') {
    classes.push('use-custom-analyzer-background');
    styles.push(`--analyzer-background: ${settings.analyzerBackground}`);
  }

  return `
<div id="colorHelperBrowserExtensionInspectionOverlay"
  data-random="${Math.random().toString(36).substring(2)}"
  class="${classes.join(' ')}"
  style="${styles.join('; ')}"
>
  <div class="tooltip" lang="${I18n.language}" dir="${I18n.dir}" style="--copy-icon:url(${copyIcon})">
    <table>
      <tbody>
        <tr class="underline">
          <td class="shade-cell">
            <small>${I18n.t('colorShade')}</small>
            <h2><strong class="shade-name"></strong></h2>

            <small class="opacity-75 alt-shade">
              <span class="alt-shade-name"></span>
            </small>
          </td>
          <td class="name-cell">
            <small>${I18n.t('colorName')}</small>
            <h2 class="color-name" dir="auto"></h2>
            
            <small class="opacity-75 quality-box">
              <span class="quality"></span>
              (&Delta;E=<span class="delta-e"></span>)
            </small>
            
          </td>
        </tr>
      </tbody>
    </table>
    <table>
      <tbody>
        
        <tr class="underline">
          <td class="label nowrap">RGB</td>
          <td><span class="color-rgb copy-value" dir="ltr"></span></td>
          <td class="has-copy-button"><a href="#" class="copy-button">${I18n.t('copy')}</a></td>
        </tr>
        <tr class="underline">
          <td class="label nowrap">HEX</td>
          <td><span class="color-hex copy-value" dir="ltr"></span></td>
          <td class="has-copy-button">
            <a href="#" class="copy-button">
              ${I18n.t('copy')}
            </a>
          </td>
        </tr>
        <tr class="hint">
          <td colspan="3">
            <small>${I18n.t('clickToPin')}</small>
          </td>
        </tr>
      </tbody>

    </table>
  </div>

  <div class="loading-spinner">
    <div class="progress"></div>
  </div>
  <div class="target"></div>
</div>
`
}

const permissionErrorMessage = () => `  
<div id="colorHelperBrowserExtensionPermissionError">  
  <div class="error" lang="${I18n.language}" dir="${I18n.dir}">
    <h1><strong>${I18n.t('permissionTitle')}</strong></h1>
    <p>
      ${I18n.t('permissionNeeded')}
    </p>
    <p>
      ${I18n.t('permissionHow').replace('about:addons', '<code>about:addons</code>')}
    </p>
    <p>
      ${I18n.t('permissionSorry')}
    </p>
  </div>
</div>
`;

async function initializeLookups() {
  if (shadeLookup && colorLookup) {
    return true;
  }

  const binaryLookupURL = chrome.runtime.getURL("node_modules/@mtillmann/colors/dist/data/binaryLookup.extended.bin")
  const binaryLookupResponse = await fetch(binaryLookupURL);
  const binaryLookup = await binaryLookupResponse.text();

  const binaryLookupMapsURL = chrome.runtime.getURL("node_modules/@mtillmann/colors/dist/data/binaryLookupMaps.extended.json");
  const binaryLookupMapsResponse = await fetch(binaryLookupMapsURL);
  let binaryLookupMaps = await binaryLookupMapsResponse.json();

  if (!settings.showShadePrefix) {
    for (const i in binaryLookupMaps.byteToShadeOffset) {
      binaryLookupMaps.byteToShadeOffset[i] = binaryLookupMaps.byteToShadeOffset[i].replace(/(Light|Dark) /, '');
    }
  }

  shadeLookup = new Colors.ShadeLookup(binaryLookup, binaryLookupMaps.byteToShadeOffset)

  const colorMapURL = chrome.runtime.getURL("node_modules/@mtillmann/colors/dist/data/colorMap.extended.json")
  const colorMapResponse = await fetch(colorMapURL);
  const colorMap = await colorMapResponse.json();

  const lookupCubeURL = chrome.runtime.getURL("node_modules/@mtillmann/colors/dist/data/lookupCube.extended.json")
  const lookupCubeResponse = await fetch(lookupCubeURL);
  const lookupCube = await lookupCubeResponse.json();

  colorLookup = new Colors.ColorLookup(lookupCube, colorMap);

  return true;

}


async function showAnalysis(crops) {

  const html = template();
  document.body.insertAdjacentHTML('beforeend', html);

  //hide the overlay late to avoid interaction during capture
  hideOverlay(true);

  //without this line the whole loading spinner and backdrop filter
  //will only work ONCE per page load... no idea why
  await new Promise(r => { setTimeout(r, 33) });

  const overlay = document.getElementById('colorHelperBrowserExtensionInspectionOverlay');

  reportAnalysisHovered(true);
  overlay.addEventListener('mouseenter', () => reportAnalysisHovered(true));
  overlay.addEventListener('mouseleave', () => reportAnalysisHovered(false));

  const target = overlay.querySelector('.target');

  if (settings.useCompatMode) {
    overlay.classList.add('uses-compat-mode');

    const image = new Image();
    await new Promise(r => image.onload = r, image.setAttribute('src', crops.full.toDataURL()));
    image.classList.add('original');
    target.appendChild(image);

  } else {
    target.appendChild(crops.full);
    crops.full.classList.add('original');
  }

  await initializeLookups();

  const tooltip = document.querySelector('#colorHelperBrowserExtensionInspectionOverlay .tooltip');

  /*
  await lookup.init(settings.showShadePrefix);
  */
  const analyzer = new Analyzer(shadeLookup, crops, progress => {
    overlay.style.setProperty('--progress', progress);
    return overlay.isConnected;
  });

  if (!await analyzer.analyze() || !overlay.isConnected) {
    return;
  }

  let activeShade = null;
  function activateShade(shade) {
    if (shade === activeShade) {
      return;
    }
    activeShade = shade;
    target.querySelector('.active')?.classList.remove('active');

    if (shade === null || !settings.highlightColorShade) {
      return;
    }

    const show = node => {
      if (!node.isConnected) {
        target.insertAdjacentElement('afterbegin', node);
      }
      // another shade may be active by now in compat mode
      node.classList.toggle('active', shade === activeShade);
    };

    const node = analyzer.getShadeNode(shade);
    node instanceof Promise ? node.then(show) : show(node);
  }

  overlay.classList.remove('loading');

  const fullContext = crops.full.getContext('2d', { willReadFrequently: true });
  const scaledContext = crops.scaled.getContext('2d', { willReadFrequently: true });


  target.addEventListener('mousemove', (e) => {

    const node = e.currentTarget.closest('.pause-on-click');
    if (node?.classList.contains('paused')) {
      return;
    }

    const fullSizeX = Math.min(Math.floor(e.layerX * window.devicePixelRatio), crops.full.width - 1);
    const fullSizeY = Math.min(Math.floor(e.layerY * window.devicePixelRatio), crops.full.height - 1);

    // same pixel the mask of the shade uses at this position
    const scaledX = Math.min(Math.floor((fullSizeX + 0.5) * crops.scaled.width / crops.full.width), crops.scaled.width - 1);
    const scaledY = Math.min(Math.floor((fullSizeY + 0.5) * crops.scaled.height / crops.full.height), crops.scaled.height - 1);

    const pixel = fullContext.getImageData(fullSizeX, fullSizeY, 1, 1).data;
    const scaledPixel = scaledContext.getImageData(scaledX, scaledY, 1, 1).data;

    tooltip.style.setProperty('--swatch-color', `rgb(${scaledPixel.slice(0, 3).join(',')})`);
    tooltip.classList.add('visible');

    const virtualEl = {
      getBoundingClientRect() {
        return {
          width: 0,
          height: 0,
          x: e.clientX,
          y: e.clientY,
          left: e.clientX,
          right: e.clientX,
          top: e.clientY,
          bottom: e.clientY
        };
      }
    };

    $FloatingUIDOM.computePosition(virtualEl, tooltip, {
      placement: "right-start",
      middleware: [$FloatingUIDOM.offset({
        mainAxis: 12,
        crossAxis: 18
      }), $FloatingUIDOM.flip(), $FloatingUIDOM.shift()]
    }).then(({ x, y }) => {
      Object.assign(tooltip.style, {
        top: `${y}px`,
        left: `${x}px`
      });
    });


    const shade = shadeLookup.shadeByRGB(scaledPixel[0], scaledPixel[1], scaledPixel[2]);
    const color = colorLookup.lookupByRGB(pixel[0], pixel[1], pixel[2], 1);


    activateShade(shade);

    const deltaE = color.colors[0].deltaE;
    let matchQuality;
    if (deltaE < 0.005) {
      matchQuality = 'matchExact';
    }
    else if (deltaE <= 0.5) {
      matchQuality = 'matchAlmostExact';
    }
    else if (deltaE <= 1) {
      matchQuality = 'matchVeryClose';
    }
    else if (deltaE <= 2) {
      matchQuality = 'matchClose';
    }
    else if (deltaE <= 4) {
      matchQuality = 'matchFair';
    }
    else if (deltaE <= 5) {
      matchQuality = 'matchModerate';
    }
    else {
      matchQuality = 'matchPoor';
    }

    const nativeAltShade = color.colors[0].altShade;
    const altShade = nativeAltShade !== shade ? nativeAltShade : '';

    if (!settings.pauseOnClick) {
      tooltip.querySelector('.hint').style.setProperty('display', 'none');
    }

    if (!settings.showMatchQuality) {
      tooltip.querySelector('.quality-box').style.setProperty('display', 'none');
    }

    if (!settings.showAlternativeShade) {
      tooltip.querySelector('.alt-shade').style.setProperty('display', 'none');
    }

    tooltip.querySelector('.alt-shade-name').textContent = altShade;
    tooltip.querySelector('.shade-name').textContent = ShadeTranslations.translate(shade, settings.language);
    const colorName = tooltip.querySelector('.color-name');
    colorName.textContent = color.colors[0].alias[0];
    colorName.title = color.colors[0].alias[0];
    tooltip.querySelector('.quality').textContent = I18n.t(matchQuality);
    tooltip.querySelector('.delta-e').textContent = deltaE.toFixed(2);
    tooltip.querySelector('.color-rgb').textContent = pixel.slice(0, 3).join(',');
    tooltip.querySelector('.color-hex').textContent = rgbToHex(...pixel.slice(0, 3));

  });

  target.addEventListener('mouseout', (e) => {
    const node = e.currentTarget.closest('.pause-on-click');

    if (node?.classList.contains('paused')) {
      return;
    }

    activateShade(null);
    tooltip.classList.remove('visible');
  });

  if (settings.pauseOnClick) {
    target.addEventListener('click', (e) => {

      if (!['CANVAS', 'IMG'].includes(e.target.tagName)) {
        return;
      }

      const node = e.currentTarget.closest('.pause-on-click');
      node?.classList.toggle('paused');
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.code === 'Escape') {
      removeAnalyzer()
    }
  });

  tooltip.addEventListener('click', (e) => {
    const cb = e.target.closest('.copy-button');
    if (cb) {
      e.preventDefault();
      copyToClipboard(cb.closest('tr').querySelector('.copy-value').textContent)
      cb.textContent = I18n.t('copied');
      setTimeout(() => {
        cb.textContent = I18n.t('copy');
      }, 1000);
    }
  });

  document.getElementById('colorHelperBrowserExtensionInspectionOverlay').addEventListener('click', (e) => {
    if (e.target === e.currentTarget) {
      removeAnalyzer();
    }
  });

}



async function getSelectedPixels() {


  const permissionsState = await chrome.runtime.sendMessage({
    message: 'check-permission'
  });



  if (!permissionsState.captureVisibleTab) {
    return false;
  }

  const screenshot = await chrome.runtime.sendMessage({
    message: 'capture', format: 'png', quality: 100
  });



  const width = SELECTION.w * window.devicePixelRatio;
  const height = SELECTION.h * window.devicePixelRatio;
  const left = SELECTION.x * window.devicePixelRatio;
  const top = SELECTION.y * window.devicePixelRatio;

  if (width * height < 10 || Number.isNaN(width * height)) {
    throw new Error('Selection too small');
  }

  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d', { willReadFrequently: true });

  const canvasToProcess = document.createElement('canvas');
  const contextToProcess = canvasToProcess.getContext('2d', { willReadFrequently: true });

  const rawImage = new Image();
  await new Promise(r => rawImage.onload = r, rawImage.setAttribute('src', screenshot.image));

  // maxPixels applies to the whole viewport, selections get their proportional share.
  // Small selections keep a minimum so they don't get too coarse
  const maxPixels = parseInt(settings.maxPixels);
  const viewportPixels = window.innerWidth * window.innerHeight * window.devicePixelRatio ** 2;
  const share = Math.min(1, (width * height) / viewportPixels);
  const pixelsToProcess = Math.max(maxPixels * share, Math.min(maxPixels, MIN_PIXELS));

  let scaledWidth = width;
  let scaledHeight = height;

  if (width * height > pixelsToProcess) {
    scaledWidth = Math.max(1, Math.round(Math.sqrt((pixelsToProcess * width) / height)));
    scaledHeight = Math.max(1, Math.round(Math.sqrt((pixelsToProcess * height) / width)));
  }

  canvasToProcess.setAttribute('width', scaledWidth);
  canvasToProcess.setAttribute('height', scaledHeight);
  contextToProcess.drawImage(rawImage, left, top, width, height, 0, 0, scaledWidth, scaledHeight);

  canvas.setAttribute('width', width);
  canvas.setAttribute('height', height);
  context.drawImage(rawImage, left, top, width, height, 0, 0, width, height);

  return { full: canvas, scaled: canvasToProcess };
}


function hideOverlay(force) {

  if (!force && selectionOverlay.classList.contains('capture-in-progress')) {
    return;
  }


  selectionOverlay.classList.add('hidden');
  selectionOverlay.classList.remove('selecting', 'hide-ants', 'capture-in-progress');
}

function resetOverlayNode() {
  ['data-start-x', 'data-start-y', 'style'].forEach(attr => selectionOverlay.removeAttribute(attr));
}

function removeAnalyzer() {
  const overlay = document.getElementById('colorHelperBrowserExtensionInspectionOverlay');
  if (overlay) {
    overlay.remove();
    reportAnalysisHovered(false);
  }
}

// lets the background hide the analyze options in the context menu, which is shared by all tabs.
// It has to be up to date before the right click, hence the hover instead of the contextmenu event
function reportAnalysisHovered(hovered) {
  // no id: the extension was reloaded, this is a leftover content script
  if (chrome.runtime?.id) {
    chrome.runtime.sendMessage({ message: 'analysis-hovered', hovered }).catch(() => { });
  }
}

function captureFullScreen() {
  removeAnalyzer();
  applySelection(
    0,
    0,
    document.documentElement.clientWidth,
    document.documentElement.clientHeight,
  )

  selectionOverlay.classList.add('selecting');
  captureSelection();
}

async function captureSelection(e) {
  if(document.getElementById('colorHelperBrowserExtensionInspectionOverlay')){
    // avoiding double capture that may occur in certain situations in firefox
    return;
  }


  e?.preventDefault();
  e?.stopPropagation();

  if (selectionOverlay.classList.contains('selecting')) {
    selectionOverlay.classList.remove('selecting');
    selectionOverlay.classList.add('hide-ants', 'capture-in-progress');

    //wait for two frames (at 60fps) to allow the browser to redraw
    await new Promise(r => { setTimeout(r, 33) });

    LOG_TIMINGS && console.time('COLORHELPER::getSelectedPixels');
    let crops;
    try {
      crops = await getSelectedPixels();


      if (!crops) {

        showErrorMessage()
        return false;
      }

    } catch (e) {
      hideOverlay(true);
      return false;
    }
    LOG_TIMINGS && console.timeEnd('COLORHELPER::getSelectedPixels');

    showAnalysis(crops);
  }
  else {
    hideOverlay();
  }

}


async function initialize() {

  if (selectionOverlay) {
    resetOverlayNode();
    removeAnalyzer();
    selectionOverlay.classList.remove('hidden', 'capture-in-progress', 'hide-ants', 'selecting');
    return;
  }
  settings = await chrome.storage.sync.get()
  await I18n.load(settings.language);

  let theme = settings.colorTheme;
  if (theme === 'System') {
    theme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'Dark' : 'Light';
  }

  document.documentElement.dataset.colorHelperTheme = theme;

  LOG_TIMINGS = settings.logTimings;
  CHARTDOWNSAMPLE = settings.chartDownSampleFactor;

  selectionOverlay = document.createElement('div');
  selectionOverlay.setAttribute('id', 'colorHelperBrowserExtensionSelectionOverlay');
  document.body.appendChild(selectionOverlay);

  selectionOverlay.addEventListener('mousedown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    resetOverlayNode(e.target);
    e.target.classList.add('selecting');

    SELECTION_START = {
      x: e.pageX - window.scrollX,
      y: e.pageY - window.scrollY,
    }
  });

  selectionOverlay.addEventListener('mouseup', captureSelection);

  // switching tabs, navigating or closing the tab
  document.addEventListener('visibilitychange', () => {
    if (document.getElementById('colorHelperBrowserExtensionInspectionOverlay')) {
      reportAnalysisHovered(document.visibilityState === 'visible');
    }
  });
  window.addEventListener('pagehide', removeAnalyzer);

  selectionOverlay.addEventListener('mousemove', (e) => {
    if (ANALYZE_OPTIONS.action === 'dom') {

      e.target.classList.add('selecting');

      const x = e.pageX - window.scrollX;
      const y = e.pageY - window.scrollY;

      const elem = document.elementsFromPoint(x, y)[1];

      if (elem) {
        const bounds = elem.getBoundingClientRect();

        const x = bounds.x;
        const y = bounds.y;

        applySelection(
          x,
          y,
          bounds.width,
          bounds.height
        )
      }


      return;
    }

    if (!e.target.classList.contains('selecting')) {
      return;
    }

    e.preventDefault();
    e.stopPropagation();

    const x = e.pageX - window.scrollX;
    const y = e.pageY - window.scrollY;

    applySelection(
      Math.min(SELECTION_START.x, x),
      Math.min(SELECTION_START.y, y),
      Math.abs(x - SELECTION_START.x),
      Math.abs(y - SELECTION_START.y)
    )
  });

  ['click', 'dblclick', 'contextmenu'].forEach(event => {
    selectionOverlay.addEventListener(event, e => {
      e.preventDefault();
      e.stopPropagation();
      hideOverlay();
    });
  });



  document.addEventListener('keydown', (e) => {
    if (e.code === 'Escape') {
      hideOverlay();
    }


    if (e.code === 'Space' && !selectionOverlay?.classList.contains('hidden')) {
      e.preventDefault();
      e.stopPropagation();
      captureFullScreen();
    } else if (e.code === 'KeyD' && !selectionOverlay?.classList.contains('hidden')) {
      selectionOverlay?.classList.add('selecting');
      ANALYZE_OPTIONS.action = 'dom';
    }
  });
}

function showErrorMessage() {

  hideOverlay(true);
  document.body.insertAdjacentHTML('beforeend', permissionErrorMessage());

  document.getElementById('colorHelperBrowserExtensionPermissionError').addEventListener('click', (e) => {
    e.currentTarget.remove();
  });

}


chrome.runtime.onMessage.addListener(async (req, sender, res) => {
  if (req.message === 'init') {


    res({})
    await initialize();

    ANALYZE_OPTIONS = req.options;
    if (ANALYZE_OPTIONS.action === 'viewport') {
      captureFullScreen(req.options.type);
    }

    if (ANALYZE_OPTIONS.info) {
      const srcUrl = ANALYZE_OPTIONS.info.srcUrl;
      const elems = [...document.images].filter(i => i.src === srcUrl);
      const elem = [...elems].filter(e => {
        const rect = e.getBoundingClientRect();
        //check if the image is at least partially visible
        return (
          rect.top <= (window.innerHeight || document.documentElement.clientHeight) &&
          rect.left <= (window.innerWidth || document.documentElement.clientWidth) &&
          rect.bottom >= 0 &&
          rect.right >= 0
        );
      }).pop();

      if (elem) {
        //wait 100 ms
        await new Promise(r => setTimeout(r, 100));
        const bounds = elem.getBoundingClientRect();

        selectionOverlay.classList.add('selecting');

        applySelection(
          bounds.x,
          bounds.y,
          bounds.width,
          bounds.height
        )
        
        captureSelection()
      }

    }



  }
  return true
})
