export interface BoundingBox {
  id?: string;
  name: string;
  raw?: string;
  confidence: number;
  rect: {
    x: number;
    y: number;
    w: number;
    h: number;
  };
}

export interface ScanSession {
  inputMode: "image" | "text";
  imageFile: File | null;
  uploadedImage: string | null;
  detectedBoxes: BoundingBox[];
  currentIngredients: string[];
  manualIngredients: string[];
  suggestedRecipes: any[];
  showResults: boolean;
  minConfidence: number;
}

const STORAGE_KEY = "smartchef_active_scan_session";

let sessionState: ScanSession = {
  inputMode: "image",
  imageFile: null,
  uploadedImage: null,
  detectedBoxes: [],
  currentIngredients: [],
  manualIngredients: [],
  suggestedRecipes: [],
  showResults: false,
  minConfidence: 25,
};

// Try to hydrate from sessionStorage on script execution
try {
  const saved = sessionStorage.getItem(STORAGE_KEY);
  if (saved) {
    const parsed = JSON.parse(saved);
    sessionState = {
      ...sessionState,
      ...parsed,
    };
  }
} catch (e) {
  // Ignore JSON parse error
}

export function getScanSession(): ScanSession {
  return sessionState;
}

export function updateScanSession(updates: Partial<ScanSession>) {
  sessionState = { ...sessionState, ...updates };
  try {
    // Exclude imageFile since it's not JSON serializable
    const { imageFile, ...serializable } = sessionState;
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(serializable));
  } catch (e) {
    // If quota exceeded or private mode, memory state still holds
  }
}

export function clearScanSession() {
  sessionState = {
    inputMode: "image",
    imageFile: null,
    uploadedImage: null,
    detectedBoxes: [],
    currentIngredients: [],
    manualIngredients: [],
    suggestedRecipes: [],
    showResults: false,
    minConfidence: 25,
  };
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch (e) {}
}
