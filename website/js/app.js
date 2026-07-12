/* ===========================================
   Hardware Portfolio v2 - Main Application
   吴学纯 - 嵌入式硬件工程师
   3D Particles, Card Tilt, Scroll Animations
   =========================================== */

const el = {
  header:     document.querySelector(".header"),
  grid:       document.getElementById("projectsGrid"),
  filterBtns: document.querySelectorAll(".filter-btn"),
  lightbox:   document.getElementById("lightbox"),
  lightboxImg: document.getElementById("lightboxImg"),
  lightboxClose: document.querySelector(".lightbox-close"),
  lightboxPrev: document.querySelector(".lightbox-nav.prev"),
  lightboxNext: document.querySelector(".lightbox-nav.next"),
  modal:      document.getElementById("projectModal"),
  modalClose: document.querySelector(".modal-close"),
  modalBody:  document.querySelector(".modal-body"),
  countEl:    document.getElementById("projectsCount"),
  yearEl:     document.getElementById("yearEl")
};

let projects = [], categories = [], activeFilter = "all", lightboxImages = [], lightboxIndex = 0;

function assetPath(p) {
  const d = window.location.pathname.replace(/\/+[^/]*$/, "").split("/").filter(s => s).length;
  return (d > 0 ? "../".repeat(d) : "") + p;
}

function escapeHtml(t) { const d = document.createElement("div"); d.textContent = t; return d.innerHTML; }

// ===== CANVAS PARTICLE SYSTEM =====
function initParticles() {
  const canvas = document.getElementById("particleCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  let w, h, particles = [];
  const COUNT = 60;
  
  function resize() {
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener("resize", resize);
  
  for (let i = 0; i < COUNT; i++) {
    particles.push({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.5,
      vy: (Math.random() - 0.5) * 0.5,
      r: Math.random() * 1.5 + 0.5,
      pulse: Math.random() * Math.PI * 2
    });
  }
  
  function draw() {
    ctx.clearRect(0, 0, w, h);
    const t = Date.now() * 0.001;
    
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.pulse += 0.01;
      if (p.x < 0) p.x = w;
      if (p.x > w) p.x = 0;
      if (p.y < 0) p.y = h;
      if (p.y > h) p.y = 0;
      
      const alpha = 0.3 + Math.sin(p.pulse) * 0.15;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(0, 245, 160, " + alpha + ")";
      ctx.fill();
      
      // Circuit connections
      for (let j = i + 1; j < particles.length; j++) {
        const q = particles[j];
        const dx = p.x - q.x, dy = p.y - q.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 180) {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(q.x, q.y);
          ctx.strokeStyle = "rgba(0, 245, 160, " + (0.04 * (1 - dist / 180)) + ")";
          ctx.lineWidth = 0.5;
          ctx.stroke();
        }
      }
    }
    requestAnimationFrame(draw);
  }
  draw();
}

// ===== 3D CARD TILT =====
function initCardTilt() {
  const grid = el.grid;
  if (!grid) return;
  
  grid.addEventListener("mousemove", function(e) {
    const cards = grid.querySelectorAll(".project-card");
    cards.forEach(function(card) {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const w = rect.width, h = rect.height;
      const rotateY = ((x / w) * 2 - 1) * 8;
      const rotateX = ((y / h) * 2 - 1) * -8;
      card.style.transform = "perspective(800px) rotateX(" + rotateX + "deg) rotateY(" + rotateY + "deg) scale3d(1.02,1.02,1.02)";
    });
  });
  
  grid.addEventListener("mouseleave", function() {
    const cards = grid.querySelectorAll(".project-card");
    cards.forEach(function(card) {
      card.style.transform = "perspective(800px) rotateX(0deg) rotateY(0deg) scale3d(1,1,1)";
    });
  });
}

// ===== SCROLL REVEAL =====
function initReveal() {
  const obs = new IntersectionObserver(function(entries) {
    entries.forEach(function(e) {
      if (e.isIntersecting) {
        e.target.classList.add("visible");
      }
    });
  }, { threshold: 0.1 });
  
  document.querySelectorAll(".reveal").forEach(function(el) {
    obs.observe(el);
  });
  
  // Resume block animation
  document.querySelectorAll(".resume-block").forEach(function(el) {
    obs.observe(el);
  });
}

// ===== COUNTER ANIMATION =====
function animateCounter(el, target, suffix) {
  if (!el) return;
  let current = 0;
  const step = Math.ceil(target / 60);
  const timer = setInterval(function() {
    current += step;
    if (current >= target) {
      current = target;
      clearInterval(timer);
    }
    el.textContent = current + (suffix || "");
  }, 20);
}

// ===== INIT =====
function init() {
  if (typeof PROJECTS_DATA === "undefined") return;
  projects = PROJECTS_DATA.projects;
  categories = PROJECTS_DATA.categories;
  
  if (el.yearEl) el.yearEl.textContent = new Date().getFullYear();
  
  initParticles();
  renderProjects(projects);
  setupFilters();
  setupLightbox();
  setupModal();
  setupScroll();
  updateStats();
  initCardTilt();
  initReveal();
  
  // Animate counters when stats section is visible
  const statsObs = new IntersectionObserver(function(entries) {
    entries.forEach(function(e) {
      if (e.isIntersecting) {
        const stats = document.querySelector("#statProjects .stat-number");
        const pdfs = document.querySelector("#statPdfs .stat-number");
        const imgs = document.querySelector("#statImages .stat-number");
        if (stats) animateCounter(stats, projects.length);
        if (pdfs) {
          let t = 0; projects.forEach(function(p) { t += p.schPdf.length + p.pcbPdf.length + p.otherPdf.length; });
          animateCounter(pdfs, t);
        }
        if (imgs) {
          let t = 0; projects.forEach(function(p) { t += p.images.length; });
          animateCounter(imgs, t);
        }
        statsObs.unobserve(e.target);
      }
    });
  }, { threshold: 0.3 });
  const statsSection = document.querySelector(".stats-section");
  if (statsSection) statsObs.observe(statsSection);
}

function renderProjects(list) {
  if (!el.grid) return;
  el.grid.innerHTML = list.map(function(project) {
    const idx = projects.indexOf(project);
    const thumb = project.images.find(function(i) { return /3D/i.test(i); }) || project.images[0] || "";
    return \x60
      <div class="project-card" data-index="${idx}" style="--delay: ${idx * 0.05}s">
        <div class="project-card-image">
          <img src="${assetPath(thumb)}" alt="${escapeHtml(project.name)}" loading="lazy"
            onerror="this.parentElement.innerHTML='<div class=no-image><span>\u{1F4CB}</span><p>${escapeHtml(project.name)}</p></div>'">
          <div class="project-card-overlay">
            <div class="project-card-actions">
              <button class="btn-view" onclick="openProjectDetail(${idx})" title="查看详情">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/></svg>
                查看
              </button>
            </div>
          </div>
          <div class="project-badge">${escapeHtml(project.category)}</div>
        </div>
        <div class="project-card-info">
          <h3>${escapeHtml(project.name)}</h3>
          <div class="project-meta">
            <span>${project.images.length} 张图片</span>
            <span>${project.schPdf.length + project.pcbPdf.length} 份图纸</span>
          </div>
        </div>
      </div>
    \x60;
  }).join("");
  
  // Re-init card tilt after render
  initCardTilt();
}

function setupFilters() {
  el.filterBtns.forEach(function(btn) {
    btn.addEventListener("click", function() {
      el.filterBtns.forEach(function(b) { b.classList.remove("active"); });
      btn.classList.add("active");
      activeFilter = btn.dataset.filter;
      var filtered = activeFilter === "all" ? projects : projects.filter(function(p) { return p.category === activeFilter; });
      renderProjects(filtered);
    });
  });
}

function setupLightbox() {
  el.lightboxClose.addEventListener("click", closeLightbox);
  el.lightboxPrev.addEventListener("click", function() { navigateLightbox(-1); });
  el.lightboxNext.addEventListener("click", function() { navigateLightbox(1); });
  document.addEventListener("keydown", function(e) {
    if (!el.lightbox.classList.contains("active")) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft") navigateLightbox(-1);
    if (e.key === "ArrowRight") navigateLightbox(1);
  });
  el.lightbox.addEventListener("click", function(e) { if (e.target === el.lightbox) closeLightbox(); });
}

function openLightbox(images, index) {
  lightboxImages = images;
  lightboxIndex = index;
  updateLightboxImage();
  el.lightbox.classList.add("active");
  document.body.style.overflow = "hidden";
}

function closeLightbox() {
  el.lightbox.classList.remove("active");
  document.body.style.overflow = "";
}

function navigateLightbox(dir) {
  lightboxIndex = (lightboxIndex + dir + lightboxImages.length) % lightboxImages.length;
  updateLightboxImage();
}

function updateLightboxImage() {
  if (!lightboxImages.length) return;
  el.lightboxImg.src = assetPath(lightboxImages[lightboxIndex]);
  el.lightboxImg.alt = "3D View " + (lightboxIndex + 1);
}

// Preload adjacent images
function preloadAdjacent() {
  if (lightboxImages.length <= 1) return;
  var next = (lightboxIndex + 1) % lightboxImages.length;
  var prev = (lightboxIndex - 1 + lightboxImages.length) % lightboxImages.length;
  var i1 = new Image(); i1.src = assetPath(lightboxImages[next]);
  var i2 = new Image(); i2.src = assetPath(lightboxImages[prev]);
}

function setupModal() {
  el.modalClose.addEventListener("click", closeModal);
  el.modal.addEventListener("click", function(e) { if (e.target === el.modal) closeModal(); });
  document.addEventListener("keydown", function(e) { if (e.key === "Escape" && el.modal.classList.contains("active")) closeModal(); });
}

function openProjectDetail(index) {
  var project = projects[index];
  if (!project) return;
  window.currentProjectImages = project.images;
  
  var html = "<div class=\"modal-header-section\">" +
    "<div class=\"modal-category-badge\">" + escapeHtml(project.category) + "</div>" +
    "<h2>" + escapeHtml(project.name) + "</h2>" +
    "<p class=\"modal-subtitle\">" + (project.schPdf.length + project.pcbPdf.length + project.otherPdf.length) +
    " 份设计文件 · " + project.images.length + " 张预览图</p></div>";
  
  if (project.images.length > 0) {
    html += "<div class=\"modal-section\"><h3 class=\"modal-section-title\">" +
      "<svg width=\"22\" height=\"22\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"><path d=\"M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 002 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z\"/><circle cx=\"12\" cy=\"12\" r=\"3\"/></svg>" +
      "3D 预览图</h3><div class=\"gallery-grid\">";
    project.images.forEach(function(img, i) {
      html += "<div class=\"gallery-item\" onclick=\"openLightbox(window.currentProjectImages, " + i + ")\">" +
        "<img src=\"" + assetPath(img) + "\" alt=\"3D View " + (i+1) + "\" loading=\"lazy\">" +
        "<div class=\"gallery-item-overlay\"><svg width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"><circle cx=\"12\" cy=\"12\" r=\"3\"/><path d=\"M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z\"/></svg></div></div>";
    });
    html += "</div></div>";
  }
  
  function pdfGroup(title, icon, pdfs) {
    if (!pdfs || !pdfs.length) return "";
    var h = "<div class=\"modal-section\"><h3 class=\"modal-section-title\">" + icon + escapeHtml(title) + "</h3><div class=\"pdf-list\">";
    pdfs.forEach(function(p) {
      var name = p.replace(/^.*[/\\\\]/, "");
      h += "<a href=\"" + assetPath(p) + "\" target=\"_blank\" class=\"pdf-link\">" +
        "<svg width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"><path d=\"M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z\"/><polyline points=\"14 2 14 8 20 8\"/><line x1=\"16\" y1=\"13\" x2=\"8\" y2=\"13\"/><line x1=\"16\" y1=\"17\" x2=\"8\" y2=\"17\"/></svg>" +
        escapeHtml(name) + "<span class=\"pdf-badge\">查看</span></a>";
    });
    h += "</div></div>";
    return h;
  }
  
  html += pdfGroup("原理图 (Schematic)",
    "<svg width=\"22\" height=\"22\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"><circle cx=\"12\" cy=\"12\" r=\"3\"/><path d=\"M12 2v7m0 6v7M2 12h7m6 0h7\"/></svg>",
    project.schPdf);
  html += pdfGroup("PCB 设计图",
    "<svg width=\"22\" height=\"22\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"><rect x=\"2\" y=\"3\" width=\"20\" height=\"14\" rx=\"2\" ry=\"2\"/><line x1=\"8\" y1=\"21\" x2=\"16\" y2=\"21\"/><line x1=\"12\" y1=\"17\" x2=\"12\" y2=\"21\"/></svg>",
    project.pcbPdf);
  html += pdfGroup("技术文档",
    "<svg width=\"22\" height=\"22\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"><path d=\"M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z\"/><polyline points=\"14 2 14 8 20 8\"/></svg>",
    [...project.otherPdf, ...project.docFiles]);
  
  el.modalBody.innerHTML = html;
  el.modal.classList.add("active");
  document.body.style.overflow = "hidden";
}

function closeModal() {
  el.modal.classList.remove("active");
  document.body.style.overflow = "";
}

function updateStats() {
  var elP = document.getElementById("statProjects");
  var elF = document.getElementById("statPdfs");
  var elI = document.getElementById("statImages");
  if (elP) { var n = elP.querySelector(".stat-number"); if (n) n.textContent = projects.length; }
  if (elF) {
    var t = 0; projects.forEach(function(p) { t += p.schPdf.length + p.pcbPdf.length + p.otherPdf.length; });
    var n = elF.querySelector(".stat-number"); if (n) n.textContent = t;
  }
  if (elI) {
    var t = 0; projects.forEach(function(p) { t += p.images.length; });
    var n = elI.querySelector(".stat-number"); if (n) n.textContent = t;
  }
  if (el.countEl) el.countEl.textContent = projects.length;
}

function setupScroll() {
  window.addEventListener("scroll", function() {
    document.querySelector(".header").classList.toggle("scrolled", window.pageYOffset > 100);
  });
}

// ===== HAMBURGER MENU =====
document.getElementById("hamburger")?.addEventListener("click", function() {
  document.getElementById("headerNav")?.classList.toggle("mobile-open");
});
document.querySelectorAll(".header-nav a").forEach(function(a) {
  a.addEventListener("click", function() {
    document.getElementById("headerNav")?.classList.remove("mobile-open");
  });
});

document.addEventListener("DOMContentLoaded", init);
