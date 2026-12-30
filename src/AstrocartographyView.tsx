

import AstroWorkspace from "./AstroWorkspace";
import { loadMapGeometry } from "./mapGeometry";

// Start fetching geography as soon as the Astrocartography tab opens.
// AstroWorkspace handles failures and provides a retry control.
void loadMapGeometry().catch(() => {});

export default AstroWorkspace;
