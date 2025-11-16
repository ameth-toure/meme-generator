// Fabric.js initialization and basic meme actions

let canvas;
let currentImage = null;
let originalImageSrc = null;

// Firebase instances
let firebaseApp = null;
let firestore = null;
let storage = null;

// À remplir avec vos identifiants Firebase
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_AUTH_DOMAIN",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_STORAGE_BUCKET",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID"
};

/**
 * Scale and center an image on the canvas while preserving aspect ratio.
 */
function addImageToCanvas(img) {
  const canvasWidth = canvas.getWidth();
  const canvasHeight = canvas.getHeight();

  const maxWidth = canvasWidth * 0.95;
  const maxHeight = canvasHeight * 0.95;

  const scale = Math.min(maxWidth / img.width, maxHeight / img.height, 1);

  img.set({
    left: canvasWidth / 2,
    top: canvasHeight / 2,
    originX: "center",
    originY: "center"
  });

  img.scale(scale);
  canvas.add(img);
  canvas.setActiveObject(img);
  canvas.requestRenderAll();
}

/**
 * Create stylized meme text.
 */
function createMemeText(content, position) {
  const strokeWidth = 6;
  const text = new fabric.IText(content, {
    fontFamily: "Impact, Poppins, Arial, sans-serif",
    fontSize: 64,
    fill: "#ffffff",
    stroke: "#000000",
    strokeWidth,
    textAlign: "center",
    originX: "center",
    originY: "center",
    shadow: "rgba(0,0,0,0.15) 0px 3px 2px",
    hasBorders: true,
    hasControls: true,
    lockScalingFlip: true,
    editable: true
  });

  const padding = 20;
  const y =
    position === "top"
      ? padding + text.height / 2 + strokeWidth
      : canvas.getHeight() - padding - text.height / 2 - strokeWidth;

  text.set({
    left: canvas.getWidth() / 2,
    top: y
  });

  // Ensure text fits horizontally by scaling down if needed
  const maxWidth = canvas.getWidth() * 0.92;
  if (text.width > maxWidth) {
    const s = maxWidth / text.width;
    text.scale(s);
  }

  canvas.add(text);
  canvas.setActiveObject(text);
  canvas.requestRenderAll();
}

/**
 * Export the canvas to a data URL and trigger a download.
 */
function downloadMeme() {
  // Use a multiplier for higher resolution export
  const dataUrl = canvas.toDataURL({
    format: "png",
    enableRetinaScaling: true,
    multiplier: 2
  });

  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = "meme.png";
  document.body.appendChild(a);
  a.click();
  a.remove();

  // Galerie locale: on évite d'insérer pour ne pas dupliquer avec Firestore temps réel
  addToGallery(dataUrl);

  // Upload Cloud (silencieux si non configuré)
  saveMemeToCloud(dataUrl).catch((err) => {
    console.error("Upload Firebase échoué/ignoré:", err);
  });
}

/**
 * Append an image dataURL to the gallery grid.
 */
function addToGallery(dataUrl) {
  // Intentionnellement vide pour éviter les doublons avec onSnapshot.
  // Si nécessaire, on pourrait faire un aperçu local ici.
}

function addRemoteMemeToGallery(url, createdAt) {
  const grid = document.getElementById("memeGallery");
  if (!grid) return;

  const wrapper = document.createElement("div");
  wrapper.className = "gallery-item";

  const img = document.createElement("img");
  img.src = url;
  img.alt = "Mème stocké";

  const actions = document.createElement("div");
  actions.style.display = "flex";
  actions.style.alignItems = "center";
  actions.style.justifyContent = "space-between";
  actions.style.gap = "8px";
  actions.style.padding = "8px 10px";

  const dateEl = document.createElement("span");
  dateEl.className = "muted";
  dateEl.style.fontSize = "0.85rem";
  dateEl.textContent = formatCreatedAt(createdAt);

  const copyBtn = document.createElement("button");
  copyBtn.className = "btn btn-outline";
  copyBtn.textContent = "Copier lien";
  copyBtn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(url);
      alert("Lien copié dans le presse-papier.");
    } catch (e) {
      console.error("Impossible de copier:", e);
      alert("Erreur lors de la copie du lien.");
    }
  });
  actions.appendChild(dateEl);
  actions.appendChild(copyBtn);

  wrapper.appendChild(img);
  wrapper.appendChild(actions);
  grid.appendChild(wrapper);
}

function formatCreatedAt(createdAt) {
  try {
    if (!createdAt) return "Date inconnue";
    if (createdAt.seconds) return new Date(createdAt.seconds * 1000).toLocaleString();
    return new Date(createdAt).toLocaleString();
  } catch {
    return "Date inconnue";
  }
}

function setGalleryLoading(isLoading) {
  const grid = document.getElementById("memeGallery");
  if (!grid) return;
  grid.classList.toggle("loading", !!isLoading);
}

function setupCanvas() {
  canvas = new fabric.Canvas("meme-canvas", {
    preserveObjectStacking: true,
    backgroundColor: "#ffffff",
    selection: true
  });

  // Make canvas crisp on HiDPI displays without changing layout size
  const el = canvas.getElement();
  const cssWidth = el.width;
  const cssHeight = el.height;
  const ratio = window.devicePixelRatio || 1;
  canvas.setDimensions({ width: cssWidth * ratio, height: cssHeight * ratio });
  canvas.setViewportTransform([ratio, 0, 0, ratio, 0, 0]);
}

function wireUI() {
  const imageInput = document.getElementById("imageInput");
  const addTopTextBtn = document.getElementById("addTopTextBtn");
  const addBottomTextBtn = document.getElementById("addBottomTextBtn");
  const downloadBtn = document.getElementById("downloadBtn");
  const brightnessRange = document.getElementById("brightnessRange");
  const contrastRange = document.getElementById("contrastRange");
  const saturationRange = document.getElementById("saturationRange");
  const rotationRange = document.getElementById("rotationRange");
  const brightnessValue = document.getElementById("brightnessValue");
  const contrastValue = document.getElementById("contrastValue");
  const saturationValue = document.getElementById("saturationValue");
  const rotationValue = document.getElementById("rotationValue");
  const resetBtn = document.getElementById("resetBtn");

  imageInput.addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result;
      fabric.Image.fromURL(
        dataUrl,
        (img) => {
          // Remove previous image if any
          if (currentImage) {
            canvas.remove(currentImage);
          }
          originalImageSrc = dataUrl;
          currentImage = img;
          // Ensure filters array exists
          currentImage.filters = [];
          addImageToCanvas(currentImage);
          resetControls();
        },
        { crossOrigin: "anonymous" }
      );
    };
    reader.readAsDataURL(file);

    // Reset the input so the same file can be selected again if desired
    e.target.value = "";
  });

  addTopTextBtn.addEventListener("click", () => {
    createMemeText("TEXTE HAUT", "top");
  });

  addBottomTextBtn.addEventListener("click", () => {
    createMemeText("TEXTE BAS", "bottom");
  });

  downloadBtn.addEventListener("click", downloadMeme);

  // Basic keyboard shortcuts
  document.addEventListener("keydown", (e) => {
    const active = canvas.getActiveObject();
    if (!active) return;

    // Delete active object with Delete or Backspace
    if (e.key === "Delete" || e.key === "Backspace") {
      canvas.remove(active);
      canvas.requestRenderAll();
    }
  });

  function updateOutputs() {
    if (brightnessRange && brightnessValue) brightnessValue.textContent = String(parseFloat(brightnessRange.value).toFixed(1));
    if (contrastRange && contrastValue) contrastValue.textContent = String(parseFloat(contrastRange.value).toFixed(1));
    if (saturationRange && saturationValue) saturationValue.textContent = String(parseFloat(saturationRange.value).toFixed(1));
    if (rotationRange && rotationValue) rotationValue.textContent = `${parseInt(rotationRange.value, 10)}°`;
  }

  function applyFiltersFromUI() {
    if (!currentImage) return;

    const b = brightnessRange ? parseFloat(brightnessRange.value) : 0;
    const c = contrastRange ? parseFloat(contrastRange.value) : 0;
    const s = saturationRange ? parseFloat(saturationRange.value) : 0;

    const filters = [];
    if (b !== 0) filters.push(new fabric.Image.filters.Brightness({ brightness: b }));
    if (c !== 0) filters.push(new fabric.Image.filters.Contrast({ contrast: c }));
    if (s !== 0) filters.push(new fabric.Image.filters.Saturation({ saturation: s }));

    currentImage.filters = filters;
    currentImage.applyFilters();
    canvas.requestRenderAll();
  }

  function applyRotationFromUI() {
    if (!currentImage || !rotationRange) return;
    const angle = parseInt(rotationRange.value, 10) || 0;
    currentImage.set("angle", angle);
    canvas.requestRenderAll();
  }

  function resetControls() {
    if (brightnessRange) brightnessRange.value = "0";
    if (contrastRange) contrastRange.value = "0";
    if (saturationRange) saturationRange.value = "0";
    if (rotationRange) rotationRange.value = "0";
    updateOutputs();
    applyFiltersFromUI();
    applyRotationFromUI();
  }

  function resetImage() {
    if (!originalImageSrc) {
      resetControls();
      return;
    }
    fabric.Image.fromURL(
      originalImageSrc,
      (img) => {
        if (currentImage) canvas.remove(currentImage);
        currentImage = img;
        currentImage.filters = [];
        addImageToCanvas(currentImage);
        resetControls();
      },
      { crossOrigin: "anonymous" }
    );
  }

  if (brightnessRange) brightnessRange.addEventListener("input", () => { updateOutputs(); applyFiltersFromUI(); });
  if (contrastRange) contrastRange.addEventListener("input", () => { updateOutputs(); applyFiltersFromUI(); });
  if (saturationRange) saturationRange.addEventListener("input", () => { updateOutputs(); applyFiltersFromUI(); });
  if (rotationRange) rotationRange.addEventListener("input", () => { updateOutputs(); applyRotationFromUI(); });
  if (resetBtn) resetBtn.addEventListener("click", resetImage);
}

window.addEventListener("DOMContentLoaded", () => {
  setupCanvas();
  wireUI();
  initFirebase();
  subscribeToMemesRealtime();
});

function initFirebase() {
  try {
    if (!firebaseApp && firebase && firebase.initializeApp) {
      firebaseApp = firebase.initializeApp(firebaseConfig);
      firestore = firebase.firestore();
      storage = firebase.storage();
    }
  } catch (_) {
    // silencieux si firebase non chargé ou config manquante
  }
}

async function saveMemeToCloud(dataUrl) {
  if (!storage || !firestore) throw new Error("Firebase non configuré");
  try {
    setGalleryLoading(true);
    const blob = await dataUrlToBlob(dataUrl);
    const fileName = `memes/meme_${Date.now()}.png`;
    const ref = storage.ref().child(fileName);
    await ref.put(blob);
    const url = await ref.getDownloadURL();
    await firestore.collection("memes").add({
      url,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
  } catch (e) {
    console.error("Erreur upload Firebase:", e);
    alert("Erreur lors de la sauvegarde Cloud. Vérifiez la console et vos règles Firebase.");
    throw e;
  } finally {
    setGalleryLoading(false);
  }
}

function dataUrlToBlob(dataUrl) {
  return fetch(dataUrl).then(r => r.blob());
}

function subscribeToMemesRealtime() {
  if (!firestore) return;
  try {
    setGalleryLoading(true);
    const grid = document.getElementById("memeGallery");
    if (!grid) return;
    firestore
      .collection("memes")
      .orderBy("createdAt", "desc")
      .onSnapshot(
        (snapshot) => {
          grid.innerHTML = "";
          snapshot.forEach((doc) => {
            const d = doc.data();
            if (d && d.url) addRemoteMemeToGallery(d.url, d.createdAt);
          });
          setGalleryLoading(false);
        },
        (error) => {
          console.error("onSnapshot error:", error);
          setGalleryLoading(false);
          alert("Erreur Firestore (lecture). Vérifiez les règles et la console.");
        }
      );
  } catch (e) {
    console.error("subscribeToMemesRealtime error:", e);
    setGalleryLoading(false);
  }
}


