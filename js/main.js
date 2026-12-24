const CASE_STUDY_LABELS = [
  ["overview", "1. Overview"],
  ["problem", "2. Problem"],
  ["usersAndUseCase", "3. Users & Use Case"],
  ["objectivesAndScope", "4. Objectives & Scope"],
  ["technologiesAndMethods", "5. Technologies & Methods"],
  ["implementationApproach", "6. Implementation Approach"],
  ["keyOutputsAndFeatures", "7. Key Outputs & Features"],
  ["evidenceAndDiagrams", "8. Evidence & Diagrams"],
  ["challengesAndFixes", "9. Challenges & Fixes"],
  ["testingAndEvaluation", "10. Testing & Evaluation"],
  ["resultsAndLimitations", "11. Results & Limitations"],
  ["lessonsAndFutureImprovements", "12. Lessons & Future Improvements"],
  ["sourceAndArtifactLinks", "13. Source & Artifact Links"]
];

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

async function loadProjects() {
  const response = await fetch("data/projects.json");
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  const data = await response.json();
  return Array.isArray(data.projects) ? data.projects : [];
}

function initNavigation() {
  const toggle = document.querySelector(".nav-toggle");
  const nav = document.getElementById("nav-menu");
  if (!toggle || !nav) return;

  toggle.addEventListener("click", () => {
    const isOpen = nav.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded", String(isOpen));
  });

  nav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      nav.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
    });
  });
}

function initBackToTop() {
  const btn = document.getElementById("back-to-top");
  if (!btn) return;

  const updateVisibility = () => {
    btn.hidden = window.scrollY < 320;
  };

  window.addEventListener("scroll", updateVisibility, { passive: true });
  btn.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
  updateVisibility();
}

function renderProjectCards(projects, grid, status) {
  if (!projects.length) {
    grid.innerHTML = "";
    status.textContent = "No projects match this filter.";
    return;
  }

  status.textContent = `Showing ${projects.length} project${projects.length === 1 ? "" : "s"}.`;
  grid.innerHTML = projects
    .map((project) => {
      const tagsHtml = (project.tags || [])
        .map((tag) => `<li class="tag">${escapeHtml(tag)}</li>`)
        .join("");

      const mediaHtml = project.screenshot
        ? `<img src="${escapeHtml(project.screenshot)}" alt="${escapeHtml(project.screenshotAlt || project.title)}">`
        : `<p class="meta">${escapeHtml(project.evidenceNote || "Screenshots deferred.")}</p>`;

      return `
        <article class="card">
          <h3>${escapeHtml(project.title)}</h3>
          <p class="meta">${escapeHtml(project.language)}</p>
          <p>${escapeHtml(project.summary)}</p>
          <ul class="tag-list">${tagsHtml}</ul>
          ${mediaHtml}
          <div class="actions-row">
            <a class="btn btn-primary" href="case-study.html?id=${encodeURIComponent(project.id)}">Read Case Study</a>
            <a class="btn btn-secondary" href="${escapeHtml(project.repoUrl)}" target="_blank" rel="noopener noreferrer">Repo</a>
          </div>
        </article>
      `;
    })
    .join("");
}

async function initProjectGallery() {
  const grid = document.getElementById("project-grid");
  const status = document.getElementById("projects-status");
  if (!grid || !status) return;

  const filterButtons = Array.from(document.querySelectorAll(".filter-btn"));
  const resetBtn = document.getElementById("reset-filters");

  try {
    const allProjects = await loadProjects();

    const applyFilter = (filterValue) => {
      filterButtons.forEach((btn) => {
        const active = btn.dataset.filter === filterValue;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
      });

      const filtered =
        filterValue === "All"
          ? allProjects
          : allProjects.filter(
              (p) => p.category === filterValue || (p.tags || []).includes(filterValue)
            );

      renderProjectCards(filtered, grid, status);
    };

    filterButtons.forEach((btn) => {
      btn.addEventListener("click", () => applyFilter(btn.dataset.filter));
    });

    if (resetBtn) {
      resetBtn.addEventListener("click", () => applyFilter("All"));
    }

    applyFilter("All");
  } catch (err) {
    status.textContent = "Unable to load projects. Serve this site over HTTP (not file://).";
    console.error("Failed to load projects.json:", err);
  }
}

async function initCaseStudy() {
  const root = document.getElementById("case-study-root");
  if (!root) return;

  const params = new URLSearchParams(window.location.search);
  const projectId = params.get("id");

  if (!projectId) {
    root.innerHTML = `
      <h1>Case study not specified</h1>
      <p>Pick a project from the <a href="index.html#projects">Project Gallery</a> to view its 13-part breakdown.</p>
    `;
    return;
  }

  try {
    const projects = await loadProjects();
    const project = projects.find((p) => p.id === projectId);

    if (!project) {
      root.innerHTML = `
        <h1>Case study not found</h1>
        <p>No project matched <code>${escapeHtml(projectId)}</code>.</p>
        <p><a class="btn btn-primary" href="index.html#projects">Browse Projects</a></p>
      `;
      return;
    }

    document.title = `${project.title} Case Study | Muhammad Muslim Zaidi`;

    const tagsHtml = (project.tags || [])
      .map((tag) => `<li class="tag">${escapeHtml(tag)}</li>`)
      .join("");

    const mediaHtml = project.screenshot
      ? `<img src="${escapeHtml(project.screenshot)}" alt="${escapeHtml(project.screenshotAlt || project.title)}">`
      : `<p class="demo-disclosure">${escapeHtml(project.evidenceNote || "Screenshots deferred.")}</p>`;

    const sectionsHtml = CASE_STUDY_LABELS.map(([key, label]) => {
      const value = project.caseStudy?.[key];
      let contentHtml = `<p>${escapeHtml(value || "Not documented yet.")}</p>`;

      if (Array.isArray(value)) {
        contentHtml = `<ul>${value.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`;
      }

      return `
        <section class="case-section">
          <h2>${escapeHtml(label)}</h2>
          ${contentHtml}
        </section>
      `;
    }).join("");

    root.innerHTML = `
      <header>
        <p class="eyebrow">${escapeHtml(project.language)}</p>
        <h1>${escapeHtml(project.title)}</h1>
        <p class="lead">${escapeHtml(project.summary)}</p>
        <ul class="tag-list">${tagsHtml}</ul>
        ${mediaHtml}
      </header>
      ${sectionsHtml}
    `;
  } catch (err) {
    root.innerHTML = `
      <h1>Could not load case study</h1>
      <p>Make sure the site is served over HTTP so <code>data/projects.json</code> can be fetched.</p>
    `;
    console.error("Failed to load case study:", err);
  }
}

function initContactForm() {
  const form = document.getElementById("contact-form");
  if (!form) return;

  const statusBox = document.getElementById("contact-status");
  const fields = {
    name: {
      input: document.getElementById("contact-name"),
      error: document.getElementById("error-name"),
      validate: (v) => (v.trim().length >= 2 ? "" : "Please enter your name (at least 2 characters).")
    },
    email: {
      input: document.getElementById("contact-email"),
      error: document.getElementById("error-email"),
      validate: (v) =>
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? "" : "Please enter a valid email address."
    },
    subject: {
      input: document.getElementById("contact-subject"),
      error: document.getElementById("error-subject"),
      validate: (v) => (v.trim().length >= 3 ? "" : "Please enter a short subject.")
    },
    message: {
      input: document.getElementById("contact-message"),
      error: document.getElementById("error-message"),
      validate: (v) =>
        v.trim().length >= 10 ? "" : "Please enter a message of at least 10 characters."
    }
  };

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    statusBox.className = "status-box";
    statusBox.textContent = "";

    let hasError = false;

    Object.values(fields).forEach(({ input, error, validate }) => {
      const message = validate(input.value);
      error.textContent = message;
      input.setAttribute("aria-invalid", String(Boolean(message)));
      if (message) hasError = true;
    });

    if (hasError) {
      statusBox.textContent = "Please fix the highlighted fields before previewing.";
      return;
    }

    statusBox.classList.add("is-success");
    statusBox.textContent = `Demo preview ready for ${fields.name.input.value.trim()} — "${fields.subject.input.value.trim()}". No email was sent.`;
  });
}

document.addEventListener("DOMContentLoaded", () => {
  initNavigation();
  initBackToTop();
  initProjectGallery();
  initCaseStudy();
  initContactForm();
});