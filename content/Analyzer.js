class Analyzer {

    // share of the progress bar for each step, roughly matching their duration
    static STEPS = {
        shades: [0, 0.5],
        canvases: [0.5, 1]
    };

    /**
     * @param {function(number): boolean} onProgress receives 0 to 1, returns false to cancel
     */
    constructor(onProgress = () => true) {
        this.onProgress = onProgress;
        this.lastPause = performance.now();
    }

    /**
     * Report the progress and give the browser time to paint, at most every 50ms.
     * Returns false when the analysis was canceled
     */
    async pause([from, to], ratio) {
        if (performance.now() - this.lastPause < 50) {
            return true;
        }
        const proceed = this.onProgress(from + (to - from) * ratio);
        await new Promise(r => setTimeout(r));
        this.lastPause = performance.now();
        return proceed;
    }


    async extractShades(imageDataData, lookup){
        LOG_TIMINGS && console.time('COLORHELPER::Analyzer::extract Shades');
        const extractedShades = {};
        
        const l = imageDataData.length / 4;
        for (let i = 0; i < l; i++) {
            if (i % 2000 === 0 && !await this.pause(Analyzer.STEPS.shades, i / l)) {
                return null;
            }

            const r = imageDataData[i * 4 + 0];
            const g = imageDataData[i * 4 + 1];
            const b = imageDataData[i * 4 + 2];

            const shade = lookup.shadeByRGB(r, g, b);
            if (!(shade in extractedShades)) {
                extractedShades[shade] = [i];
                continue;
            }
            extractedShades[shade].push(i);
        }
        LOG_TIMINGS && console.timeEnd('COLORHELPER::Analyzer::extract Shades');

        return extractedShades;
    }

    /**
     * Each shade gets a mask in the scaled size. The mask is enlarged without smoothing
     * and the full size image is drawn into it, so there are only two draw calls per shade
     */
    async buildShadeCanvases(shades, crops){
        LOG_TIMINGS && console.time('COLORHELPER::Analyzer::create canvases');
        const canvases = [];

        const mask = document.createElement('canvas');
        mask.width = crops.scaled.width;
        mask.height = crops.scaled.height;
        const maskContext = mask.getContext('2d');

        const names = Object.keys(shades);
        for (let i = 0; i < names.length; i++) {
            if (!await this.pause(Analyzer.STEPS.canvases, i / names.length)) {
                return null;
            }

            const maskData = maskContext.createImageData(mask.width, mask.height);
            for (const p of shades[names[i]]) {
                maskData.data[p * 4 + 3] = 255;
            }
            maskContext.putImageData(maskData, 0, 0);

            const c = document.createElement('canvas');
            c.dataset.shade = names[i];
            c.classList.add('shade');
            c.width = crops.full.width;
            c.height = crops.full.height;

            const context = c.getContext('2d');
            context.imageSmoothingEnabled = false;
            context.drawImage(mask, 0, 0, c.width, c.height);
            context.globalCompositeOperation = 'source-in';
            context.drawImage(crops.full, 0, 0);

            canvases.push(c);
        }
        LOG_TIMINGS && console.timeEnd('COLORHELPER::Analyzer::create canvases');
        return canvases;
    }
    
    async applyCompatMode(canvases){
        LOG_TIMINGS && console.time('COLORHELPER::Analyzer::apply compat mode');
        for(let i = 0; i < canvases.length; i++){
            const image = new Image();
            await new Promise(r => image.onload = r, image.setAttribute('src', canvases[i].toDataURL()));
            image.classList.add('shade');
            image.dataset.shade = canvases[i].dataset.shade;
            canvases[i] = image;
        }
        LOG_TIMINGS && console.timeEnd('COLORHELPER::Analyzer::apply compat mode');
    }

    /**
     * analyze the image and return an array of canvases
     * 
     * @param  {} lookup 
     * @param {*} crops 
     * @returns HTMLCanvasElement[] or null when canceled
     */
    async analyze(lookup, crops) {

        const imageData = crops.scaled.getContext('2d').getImageData(0, 0, crops.scaled.width, crops.scaled.height);
        const shades = await this.extractShades(imageData.data, lookup);
        const canvases = shades && await this.buildShadeCanvases(shades, crops);

        if (!canvases) {
            return null;
        }

        if(settings.useCompatMode){
            await this.applyCompatMode(canvases);
        }
        
        return canvases;
    }

}