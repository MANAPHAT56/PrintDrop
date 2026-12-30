import { loadFont as loadPlex } from "@remotion/google-fonts/IBMPlexSansThai";
import { loadFont as loadKodchasan } from "@remotion/google-fonts/Kodchasan";

// ฟอนต์เดียวกับเว็บ (apps/web/app/layout.tsx)
loadKodchasan("normal", { weights: ["700"], subsets: ["thai", "latin"] });
loadPlex("normal", { weights: ["400", "600"], subsets: ["thai", "latin"] });
