class Analyzer {

    // share of the progress bar for each step, roughly matching their duration
    static STEPS = {
        shades: [0, 0.1],
        canvases: [0.1, 1]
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

    async buildShadeCanvases(shades, crops){
        LOG_TIMINGS && console.time('COLORHELPER::Analyzer::create canvases');
        let canvases = [];
        const sourceScale = crops.full.width / crops.scaled.width;

        const w = Math.ceil(sourceScale);
        const h = w;

        const l = crops.scaled.width * crops.scaled.height;
        let i = 0;

        for (let shade in shades) {

            const c = document.createElement('canvas');
            c.dataset.shade = shade;
            c.classList.add('shade');
            const context = c.getContext('2d');

            c.width = crops.full.width;
            c.height = crops.full.height;

            for (let p of shades[shade]) {
                if (i % 500 === 0 && !await this.pause(Analyzer.STEPS.canvases, i / l)) {
                    return null;
                }
                i++;

                const x = Math.ceil((p % crops.scaled.width) * sourceScale)
                const y = Math.ceil((~~(p / crops.scaled.width)) * sourceScale)
                context.drawImage(crops.full, x, y, w, h, x, y, w, h);
            }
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