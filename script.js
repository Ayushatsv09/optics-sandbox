const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

let currentTab = "refraction";
let isConvex = true; 
let time = 0; // Used for animated light particles

// UI Setup
const tabs = document.querySelectorAll(".tab");
const modules = document.querySelectorAll(".control-module");
const kidsGuide = document.getElementById("telescope-kids-guide");

tabs.forEach(tab => {
  tab.addEventListener("click", () => {
    tabs.forEach(t => t.classList.remove("active"));
    modules.forEach(m => m.classList.remove("active"));
    
    tab.classList.add("active");
    currentTab = tab.dataset.tab;
    document.getElementById(`ctrl-${currentTab}`).classList.add("active");
    
    if(currentTab === "telescope") kidsGuide.classList.remove("hidden");
    else kidsGuide.classList.add("hidden");
  });
});

document.getElementById("btn-convex").addEventListener("click", (e) => {
  isConvex = true;
  e.target.classList.add("active");
  document.getElementById("btn-concave").classList.remove("active");
});
document.getElementById("btn-concave").addEventListener("click", (e) => {
  isConvex = false;
  e.target.classList.add("active");
  document.getElementById("btn-convex").classList.remove("active");
});

function link(slider, disp, suf) {
  document.getElementById(slider).addEventListener("input", (e) => {
    document.getElementById(disp).innerText = e.target.value + suf;
  });
}
link("incident-angle", "angle-val", "°");
link("obj-dist", "do-val", " px");
link("focal-len", "f-val", " px");
link("obj-f", "fo-val", " px");
link("eye-f", "fe-val", " px");

document.getElementById("mat1").addEventListener("change", (e) => { document.getElementById("n1-val").innerText = e.target.options[e.target.selectedIndex].text; });
document.getElementById("mat2").addEventListener("change", (e) => { document.getElementById("n2-val").innerText = e.target.options[e.target.selectedIndex].text; });

// --- Glowing Line Helper ---
function drawGlowingLine(x1, y1, x2, y2, color, glowColor, width, isAnimated = false) {
  ctx.beginPath();
  if (isAnimated) {
    ctx.setLineDash([15, 10]); // Dashed line for photons
    ctx.lineDashOffset = -time; // Move them over time
  } else {
    ctx.setLineDash([]);
  }
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.shadowBlur = 15;
  ctx.shadowColor = glowColor;
  ctx.stroke();
  ctx.shadowBlur = 0; // reset
  ctx.setLineDash([]);
}

// --- Draw Real Glass Lenses ---
function drawGlassLens(x, y, height, width, convex) {
  ctx.fillStyle = "rgba(129, 236, 236, 0.4)"; // Frosty glass
  ctx.strokeStyle = "#00e5ff";
  ctx.lineWidth = 2;
  ctx.shadowBlur = 10;
  ctx.shadowColor = "#00e5ff";
  
  ctx.beginPath();
  if (convex) {
    // Bulging outward
    ctx.moveTo(x, y - height/2);
    ctx.quadraticCurveTo(x + width, y, x, y + height/2);
    ctx.quadraticCurveTo(x - width, y, x, y - height/2);
  } else {
    // Pinched inward (Concave)
    ctx.moveTo(x - width/2, y - height/2);
    ctx.quadraticCurveTo(x, y, x - width/2, y + height/2);
    ctx.lineTo(x + width/2, y + height/2);
    ctx.quadraticCurveTo(x, y, x + width/2, y - height/2);
    ctx.closePath();
  }
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;
}

// --- LAB 1: Colorful Refraction ---
function renderRefraction() {
  const n1 = parseFloat(document.getElementById("mat1").value);
  const n2 = parseFloat(document.getElementById("mat2").value);
  const theta1_deg = parseFloat(document.getElementById("incident-angle").value);
  const cx = canvas.width / 2; const cy = canvas.height / 2;

  // Colorful Mediums
  const colors = {"1.00": "#111", "1.33": "#0984e3", "1.52": "#636e72", "2.42": "#fdcb6e"};
  ctx.fillStyle = colors[n1.toFixed(2)]; ctx.fillRect(0, 0, canvas.width, cy); // Top
  ctx.fillStyle = colors[n2.toFixed(2)]; ctx.fillRect(0, cy, canvas.width, cy); // Bottom

  // Normal Line
  drawGlowingLine(cx, 0, cx, canvas.height, "rgba(255,255,255,0.3)", "transparent", 2, true);

  // Math
  const theta1_rad = theta1_deg * (Math.PI / 180);
  const sin_theta2 = (n1 / n2) * Math.sin(theta1_rad);
  const incX = cx - 300 * Math.sin(theta1_rad); const incY = cy - 300 * Math.cos(theta1_rad);
  
  // Laser Pointer Body
  ctx.fillStyle = "#ff007f"; ctx.fillRect(incX - 10, incY - 10, 20, 20);

  // Incident Neon Laser
  drawGlowingLine(incX, incY, cx, cy, "#39ff14", "#39ff14", 4);

  const readout = document.getElementById("refraction-data");

  if (Math.abs(sin_theta2) > 1) {
    // Total Internal Reflection (Bounces back up!)
    const refX = cx + 300 * Math.sin(theta1_rad); const refY = cy - 300 * Math.cos(theta1_rad);
    drawGlowingLine(cx, cy, refX, refY, "#39ff14", "#39ff14", 4);
    readout.innerHTML = `💥 TIR Achieved! (Bouncing)`;
  } else {
    // Refraction
    const theta2_rad = Math.asin(sin_theta2);
    const refrX = cx + 300 * Math.sin(theta2_rad); const refrY = cy + 300 * Math.cos(theta2_rad);
    drawGlowingLine(cx, cy, refrX, refrY, "#39ff14", "#39ff14", 4); // Strong Refracted
    
    // Weak Reflection
    const refX = cx + 300 * Math.sin(theta1_rad); const refY = cy - 300 * Math.cos(theta1_rad);
    drawGlowingLine(cx, cy, refX, refY, "rgba(57, 255, 20, 0.3)", "transparent", 2);

    readout.innerHTML = `Angle 2: ${ (theta2_rad * 180 / Math.PI).toFixed(1) }°`;
  }
}

// --- LAB 2: Magic Lenses ---
function renderLens() {
  const d_o = parseFloat(document.getElementById("obj-dist").value);
  let f = parseFloat(document.getElementById("focal-len").value);
  if (!isConvex) f = -f; // Concave makes focal length negative
  
  const cx = canvas.width / 2; const cy = canvas.height / 2;

  drawGlowingLine(0, cy, canvas.width, cy, "#555", "transparent", 2); // Axis
  drawGlassLens(cx, cy, 300, 30, isConvex); // Draw beautiful glass lens

  // Focal Points
  ctx.fillStyle = "#ff007f"; ctx.beginPath(); ctx.arc(cx + f, cy, 5, 0, 9); ctx.fill();
  ctx.beginPath(); ctx.arc(cx - f, cy, 5, 0, 9); ctx.fill();

  let d_i = 1 / ((1 / f) - (1 / d_o));
  const h_o = 80; const M = -d_i / d_o; const h_i = h_o * M;

  const readout = document.getElementById("lens-data");
  readout.innerHTML = `Image is: ${d_i > 0 ? "Real (Projectable)" : "Virtual (Floating)"} & ${M > 0 ? "Upright" : "Upside Down"}`;

  const objX = cx - d_o;
  
  // Colorful Ray Tracing
  // Ray 1: Parallel then focal (RED)
  drawGlowingLine(objX, cy - h_o, cx, cy - h_o, "#ff3b3b", "#ff3b3b", 2, true);
  if (isConvex) {
    drawGlowingLine(cx, cy - h_o, cx + d_i, cy - h_i, "#ff3b3b", "#ff3b3b", 2, true);
    if(d_i < 0) drawGlowingLine(cx, cy - h_o, cx + d_i, cy - h_i, "rgba(255,59,59,0.4)", "transparent", 2); // Virtual
  } else {
    // Diverging ray
    const slope = (cy - h_i - (cy - h_o)) / d_i;
    drawGlowingLine(cx, cy - h_o, canvas.width, cy - h_o + slope*(canvas.width - cx), "#ff3b3b", "#ff3b3b", 2, true);
    drawGlowingLine(cx, cy - h_o, cx + d_i, cy - h_i, "rgba(255,59,59,0.4)", "transparent", 2); // Virtual
  }

  // Ray 2: Center (BLUE)
  drawGlowingLine(objX, cy - h_o, cx + d_i, cy - h_i, "#3b82f6", "#3b82f6", 2, true);

  // Draw Object (Candle/Arrow)
  ctx.fillStyle = "#ffea00"; ctx.fillRect(objX - 5, cy - h_o, 10, h_o); // Object
  ctx.fillStyle = "#00e5ff"; ctx.fillRect(cx + d_i - 5, cy - (h_i > 0 ? h_i : 0), 10, Math.abs(h_i)); // Image
}

// --- LAB 3: Space Telescope (Animated) ---
function renderTelescope() {
  const f_o = parseFloat(document.getElementById("obj-f").value);
  const f_e = parseFloat(document.getElementById("eye-f").value);
  const cy = canvas.height / 2; const objX = 150; const eyeX = objX + f_o + f_e;

  // Background Stars
  ctx.fillStyle = "#fff"; ctx.fillRect(50, 100, 2, 2); ctx.fillRect(80, 400, 3, 3); ctx.fillRect(20, 250, 2, 2);

  drawGlassLens(objX, cy, 300, 25, true); // Big Objective Lens
  drawGlassLens(eyeX, cy, 150, 15, true); // Small Eyepiece Lens

  const focusX = objX + f_o;
  ctx.fillStyle = "#ff007f"; ctx.beginPath(); ctx.arc(focusX, cy, 5, 0, 9); ctx.fill(); // Focal Point

  const angle = 0.1; // Starlight entering at an angle
  const Ys = [cy - 100, cy, cy + 100]; // 3 Rays

  Ys.forEach(y => {
    // 1. Enter Objective (Animated yellow starlight)
    drawGlowingLine(0, y - (objX*angle), objX, y, "#ffea00", "#ffea00", 3, true);
    
    // 2. Cross Focal Point
    const focusY = cy + (f_o * angle);
    const slope = (focusY - y) / (focusX - objX);
    const exitY = focusY + slope * (eyeX - focusX);
    drawGlowingLine(objX, y, eyeX, exitY, "#ffea00", "#ffea00", 3, true);

    // 3. Exit Eyepiece (Parallel to eye)
    const exitSlope = -angle * (f_o / f_e);
    drawGlowingLine(eyeX, exitY, canvas.width, exitY + exitSlope * (canvas.width - eyeX), "#00e5ff", "#00e5ff", 4, true);
  });

  const M = f_o / f_e;
  document.getElementById("telescope-data").innerHTML = `Magnification = ${M.toFixed(1)}x Zoom!`;
}

// --- Main Animation Loop ---
function animate() {
  // Clear with a slight fade for motion blur effect
  ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  
  time += 1.5; // Speed of flowing photons

  if (currentTab === "refraction") renderRefraction();
  else if (currentTab === "lens") renderLens();
  else if (currentTab === "telescope") renderTelescope();

  requestAnimationFrame(animate);
}

// Start
animate();