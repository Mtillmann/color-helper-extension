class Analyzer {

    /**
     * @param {function(number): boolean} onProgress receives 0 to 1, returns false to cancel
     */
    constructor(lookup, crops, onProgress = () => true) {
        this.lookup = lookup;
        this.crops = crops;
        this.onProgress = onProgress;
        this.lastPause = performance.now();
        this.shades = {};
        this.nodes = {};
    }

    /**
     * Report the progress and give the browser time to paint, at most every 50ms.
     * Returns false when the analysis was canceled
     */
    async pause(progress) {
        if (performance.now() - this.lastPause < 50) {
            return true;
        }
        const proceed = this.onProgress(progress);
        await new Promise(r => setTimeout(r));
        this.lastPause = performance.now();
        return proceed;
    }

    /**
     * Collect the pixels of each shade, returns false when canceled
     */
    async analyze() {
        LOG_TIMINGS && console.time('COLORHELPER::Analyzer::extract Shades');
        const { width, height } = this.crops.scaled;
        const { data } = this.crops.scaled.getContext('2d').getImageData(0, 0, width, height);

        const l = width * height;
        for (let i = 0; i < l; i++) {
            if (i % 2000 === 0 && !await this.pause(i / l)) {
                return false;
            }

            const shade = this.lookup.shadeByRGB(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]);
            (this.shades[shade] ??= []).push(i);
        }
        LOG_TIMINGS && console.timeEnd('COLORHELPER::Analyzer::extract Shades');

        return true;
    }

    /**
     * The full size image reduced to the pixels of the given shade. Created on first use, because
     * full size canvases for all shades take a lot of time and memory on large screens
     *
     * @returns HTMLCanvasElement or a promise of an HTMLImageElement in compat mode
     */
    getShadeNode(shade) {
        return this.nodes[shade] ??= settings.useCompatMode
            ? this.createImage(this.createCanvas(shade))
            : this.createCanvas(shade);
    }

    /**
     * The pixels of the shade are a mask in the scaled size. It is enlarged without smoothing,
     * then the full size image is drawn into it
     */
    createCanvas(shade) {
        LOG_TIMINGS && console.time('COLORHELPER::Analyzer::create canvas');
        const { full, scaled } = this.crops;

        const mask = document.createElement('canvas');
        mask.width = scaled.width;
        mask.height = scaled.height;
        const maskContext = mask.getContext('2d');
        const maskData = maskContext.createImageData(mask.width, mask.height);
        for (const p of this.shades[shade] ?? []) {
            maskData.data[p * 4 + 3] = 255;
        }
        maskContext.putImageData(maskData, 0, 0);

        const c = document.createElement('canvas');
        c.dataset.shade = shade;
        c.classList.add('shade');
        c.width = full.width;
        c.height = full.height;

        const context = c.getContext('2d');
        context.imageSmoothingEnabled = false;
        context.drawImage(mask, 0, 0, c.width, c.height);
        context.globalCompositeOperation = 'source-in';
        context.drawImage(full, 0, 0);
        LOG_TIMINGS && console.timeEnd('COLORHELPER::Analyzer::create canvas');

        return c;
    }

    async createImage(canvas) {
        const image = new Image();
        await new Promise(r => image.onload = r, image.setAttribute('src', canvas.toDataURL()));
        image.classList.add('shade');
        image.dataset.shade = canvas.dataset.shade;
        return image;
    }

}
