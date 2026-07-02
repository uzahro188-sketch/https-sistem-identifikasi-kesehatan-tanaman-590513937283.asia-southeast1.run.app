import { DIPMetrics } from "../types";

// Helper to load an image into an HTMLImageElement asynchronously
export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

// Resizes image to a standardized processing dimension (max 500px)
export function getStandardCanvas(img: HTMLImageElement, maxDim = 400): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  let width = img.naturalWidth || img.width;
  let height = img.naturalHeight || img.height;

  if (width > height) {
    if (width > maxDim) {
      height = Math.round((height * maxDim) / width);
      width = maxDim;
    }
  } else {
    if (height > maxDim) {
      width = Math.round((width * maxDim) / height);
      height = maxDim;
    }
  }

  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.drawImage(img, 0, 0, width, height);
  }
  return canvas;
}

// 1. Grayscale conversion using luminance formula: Y = 0.299R + 0.587G + 0.114B
export function applyGrayscale(canvas: HTMLCanvasElement): string {
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas.toDataURL();

  const tempCanvas = document.createElement("canvas");
  tempCanvas.width = canvas.width;
  tempCanvas.height = canvas.height;
  const tempCtx = tempCanvas.getContext("2d")!;
  tempCtx.drawImage(canvas, 0, 0);

  const imgData = tempCtx.getImageData(0, 0, tempCanvas.width, tempCanvas.height);
  const data = imgData.data;

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const gray = 0.299 * r + 0.587 * g + 0.114 * b;
    data[i] = gray;
    data[i + 1] = gray;
    data[i + 2] = gray;
  }

  tempCtx.putImageData(imgData, 0, 0);
  return tempCanvas.toDataURL();
}

// 2. Box Blur / Noise reduction filter (3x3 kernel)
export function applyBlur(canvas: HTMLCanvasElement): string {
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas.toDataURL();

  const tempCanvas = document.createElement("canvas");
  tempCanvas.width = canvas.width;
  tempCanvas.height = canvas.height;
  const tempCtx = tempCanvas.getContext("2d")!;
  tempCtx.drawImage(canvas, 0, 0);

  const imgData = tempCtx.getImageData(0, 0, tempCanvas.width, tempCanvas.height);
  const data = imgData.data;
  const width = tempCanvas.width;
  const height = tempCanvas.height;

  const output = tempCtx.createImageData(width, height);
  const outData = output.data;

  // 3x3 box blur
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      let rSum = 0, gSum = 0, bSum = 0;

      for (let ky = -1; ky <= 1; ky++) {
        for (let kx = -1; kx <= 1; kx++) {
          const idx = ((y + ky) * width + (x + kx)) * 4;
          rSum += data[idx];
          gSum += data[idx + 1];
          bSum += data[idx + 2];
        }
      }

      const outIdx = (y * width + x) * 4;
      outData[outIdx] = rSum / 9;
      outData[outIdx + 1] = gSum / 9;
      outData[outIdx + 2] = bSum / 9;
      outData[outIdx + 3] = data[outIdx + 3]; // Alpha
    }
  }

  // Handle margins
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (y === 0 || y === height - 1 || x === 0 || x === width - 1) {
        const idx = (y * width + x) * 4;
        outData[idx] = data[idx];
        outData[idx + 1] = data[idx + 1];
        outData[idx + 2] = data[idx + 2];
        outData[idx + 3] = data[idx + 3];
      }
    }
  }

  tempCtx.putImageData(output, 0, 0);
  return tempCanvas.toDataURL();
}

// 3. Sobel Edge Detection (horizontal & vertical kernels)
export function applySobel(canvas: HTMLCanvasElement, threshold = 40): string {
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas.toDataURL();

  const tempCanvas = document.createElement("canvas");
  tempCanvas.width = canvas.width;
  tempCanvas.height = canvas.height;
  const tempCtx = tempCanvas.getContext("2d")!;
  tempCtx.drawImage(canvas, 0, 0);

  const imgData = tempCtx.getImageData(0, 0, tempCanvas.width, tempCanvas.height);
  const data = imgData.data;
  const width = tempCanvas.width;
  const height = tempCanvas.height;

  const output = tempCtx.createImageData(width, height);
  const outData = output.data;

  const sobelX = [
    [-1, 0, 1],
    [-2, 0, 2],
    [-1, 0, 1]
  ];
  const sobelY = [
    [-1, -2, -1],
    [0, 0, 0],
    [1, 2, 1]
  ];

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      let pixelX = 0;
      let pixelY = 0;

      for (let ky = -1; ky <= 1; ky++) {
        for (let kx = -1; kx <= 1; kx++) {
          const idx = ((y + ky) * width + (x + kx)) * 4;
          // Luminance for grayscale gradient
          const val = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
          
          pixelX += val * sobelX[ky + 1][kx + 1];
          pixelY += val * sobelY[ky + 1][kx + 1];
        }
      }

      const mag = Math.sqrt(pixelX * pixelX + pixelY * pixelY);
      const outIdx = (y * width + x) * 4;
      const edgeColor = mag > threshold ? 255 : 0;

      outData[outIdx] = edgeColor;       // R
      outData[outIdx + 1] = edgeColor;   // G
      outData[outIdx + 2] = edgeColor;   // B
      outData[outIdx + 3] = 255;         // A (Opaque edge map)
    }
  }

  tempCtx.putImageData(output, 0, 0);
  return tempCanvas.toDataURL();
}

// 4. Color Segmentation (separates healthy green leaf tissue from disease/spot yellows & browns)
export function applySegmentation(canvas: HTMLCanvasElement): string {
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas.toDataURL();

  const tempCanvas = document.createElement("canvas");
  tempCanvas.width = canvas.width;
  tempCanvas.height = canvas.height;
  const tempCtx = tempCanvas.getContext("2d")!;
  tempCtx.drawImage(canvas, 0, 0);

  const imgData = tempCtx.getImageData(0, 0, tempCanvas.width, tempCanvas.height);
  const data = imgData.data;

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    // Simple HSV-like check in RGB space for chlorophyll (green) vs lesion/necrosis (brown/yellow)
    const isGreen = g > r * 1.05 && g > b * 1.05 && g > 40;
    const isYellowBrown = r > 70 && g > 60 && b < r * 0.85;

    if (isGreen) {
      // Highlight healthy green
      data[i] = 34;    // Emerald R
      data[i + 1] = 197; // Emerald G
      data[i + 2] = 94;  // Emerald B
    } else if (isYellowBrown) {
      // Highlight disease spot (orange-red)
      data[i] = 239;   // Red-Orange R
      data[i + 1] = 68;  // Red-Orange G
      data[i + 2] = 68;  // Red-Orange B
    } else {
      // Make background dim/grayscale
      const gray = 0.299 * r + 0.587 * g + 0.114 * b;
      data[i] = Math.max(20, gray * 0.4);
      data[i + 1] = Math.max(20, gray * 0.4);
      data[i + 2] = Math.max(20, gray * 0.4);
    }
  }

  tempCtx.putImageData(imgData, 0, 0);
  return tempCanvas.toDataURL();
}

// 5. Feature Extraction & Color Histogram calculator
export function extractDIPMetrics(canvas: HTMLCanvasElement): DIPMetrics {
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return {
      chlorophyllIndex: 0,
      affectedRatio: 0,
      averageR: 0,
      averageG: 0,
      averageB: 0,
      histogram: { r: Array(16).fill(0), g: Array(16).fill(0), b: Array(16).fill(0) }
    };
  }

  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = imgData.data;

  let rSum = 0, gSum = 0, bSum = 0;
  let healthyCount = 0;
  let sickCount = 0;
  let plantPixelCount = 0;

  const rHist = Array(16).fill(0);
  const gHist = Array(16).fill(0);
  const bHist = Array(16).fill(0);

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    // Background threshold (exclude near-black and near-white pixels from plant metrics)
    const brightness = 0.299 * r + 0.587 * g + 0.114 * b;
    const isBackground = brightness < 20 || (r > 230 && g > 230 && b > 230);

    // Compute histogram (16 bins, range 0-255)
    const rBin = Math.min(15, Math.floor(r / 16));
    const gBin = Math.min(15, Math.floor(g / 16));
    const bBin = Math.min(15, Math.floor(b / 16));
    rHist[rBin]++;
    gHist[gBin]++;
    bHist[bBin]++;

    if (!isBackground) {
      plantPixelCount++;
      rSum += r;
      gSum += g;
      bSum += b;

      const isGreen = g > r * 1.05 && g > b * 1.05 && g > 40;
      const isYellowBrown = r > 70 && g > 60 && b < r * 0.85;

      if (isGreen) healthyCount++;
      if (isYellowBrown) sickCount++;
    }
  }

  const total = Math.max(1, plantPixelCount);
  const chlorophyllIndex = Math.round(((gSum - rSum) / Math.max(1, gSum + rSum)) * 100);
  const affectedRatio = plantPixelCount > 0 
    ? Math.round((sickCount / (healthyCount + sickCount || 1)) * 100) 
    : 0;

  return {
    chlorophyllIndex: Math.max(0, chlorophyllIndex), // Standardized Index
    affectedRatio: Math.min(100, affectedRatio),
    averageR: Math.round(rSum / total),
    averageG: Math.round(gSum / total),
    averageB: Math.round(bSum / total),
    histogram: {
      r: rHist,
      g: gHist,
      b: bHist
    }
  };
}
