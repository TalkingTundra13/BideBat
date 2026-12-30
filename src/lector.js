// Lector de QR y Data Matrix para navegadores sin BarcodeDetector (Safari). Se carga solo al abrir la cámara.
import { MultiFormatReader, BarcodeFormat, DecodeHintType, BinaryBitmap, HybridBinarizer, RGBLuminanceSource } from '@zxing/library';
const r = new MultiFormatReader(); r.setHints(new Map([[DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.QR_CODE, BarcodeFormat.DATA_MATRIX]]]));
export function lee({ data, width, height }) { const g = new Uint8ClampedArray(width * height); for (let i = 0; i < g.length; i++) g[i] = (data[i * 4] * 306 + data[i * 4 + 1] * 601 + data[i * 4 + 2] * 117) >> 10; try { return r.decodeWithState(new BinaryBitmap(new HybridBinarizer(new RGBLuminanceSource(g, width, height)))).getText(); } catch { return ''; } finally { r.reset(); } }
