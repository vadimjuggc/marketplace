export function compressImageFile(file, maxDimension = 1600, quality = 0.84) {
    return new Promise((resolve) => {
        if (!file || !file.type.startsWith('image/') || file.type === 'image/gif') {
            resolve(file);
            return;
        }

        const objectUrl = URL.createObjectURL(file);
        const img = new Image();

        img.onload = () => {
            URL.revokeObjectURL(objectUrl);

            const { width, height } = img;
            const needsResize = width > maxDimension || height > maxDimension;
            const needsCompress = file.size > 900 * 1024;

            if (!needsResize && !needsCompress) {
                resolve(file);
                return;
            }

            let targetWidth = width;
            let targetHeight = height;

            if (needsResize) {
                if (width >= height) {
                    targetWidth = maxDimension;
                    targetHeight = Math.round((height / width) * maxDimension);
                } else {
                    targetHeight = maxDimension;
                    targetWidth = Math.round((width / height) * maxDimension);
                }
            }

            const canvas = document.createElement('canvas');
            canvas.width = targetWidth;
            canvas.height = targetHeight;

            const ctx = canvas.getContext('2d');
            if (!ctx) {
                resolve(file);
                return;
            }

            ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

            canvas.toBlob(
                (blob) => {
                    if (!blob || blob.size >= file.size) {
                        resolve(file);
                        return;
                    }
                    const baseName = file.name.replace(/\.[^.]+$/, '') || 'photo';
                    const compressed = new File([blob], `${baseName}.jpg`, {
                        type: 'image/jpeg',
                        lastModified: Date.now(),
                    });
                    resolve(compressed);
                },
                'image/jpeg',
                quality
            );
        };

        img.onerror = () => {
            URL.revokeObjectURL(objectUrl);
            resolve(file);
        };

        img.src = objectUrl;
    });
}
