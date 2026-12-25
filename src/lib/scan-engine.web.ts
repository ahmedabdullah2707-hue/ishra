/** سفاري ما عنده قارئ QR جاهز، فـ expo-camera يستعمل zxing. نخدم ملفه من سيرفرنا بدل موقع خارجي حتى المسح ما يعتمد على أحد */
import { prepareZXingModule } from "barcode-detector";

prepareZXingModule({ overrides: { locateFile: (p: string, prefix: string) => (p.endsWith(".wasm") ? "/zxing_reader.wasm" : prefix + p) } });
