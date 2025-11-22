/*
  script.js: Handles sample data seed, job listing rendering, search/filter,
  posting new jobs (localStorage), and dynamic JSON-LD generation for job details.
*/

(function () {
  const STORAGE_KEY = "jobshub_jobs_v1";

  const sampleJobs = [
    {
      id: "job-1",
      title: "Frontend Engineer",
      company: "BrightSoft",
      location: "Remote",
      employmentType: "FULL_TIME",
      salaryMin: 60000,
      salaryMax: 90000,
      currency: "USD",
      description: "<p>Build delightful user interfaces.</p>",
      responsibilities:
        "Develop UI components, write tests, collaborate with design.",
      qualifications: "3+ years frontend experience; HTML/CSS/JS.",
      experience: "3+ years",
      applyUrl: "mailto:jobs@brightsoft.example",
      datePosted: "2025-06-01",
      validThrough: "2025-12-31",
    },
    {
      id: "job-2",
      title: "Backend Developer (Node.js)",
      company: "DataLoop",
      location: "Mumbai, IN",
      employmentType: "FULL_TIME",
      salaryMin: 800000,
      salaryMax: 1400000,
      currency: "INR",
      description: "<p>Work on scalable REST and GraphQL services.</p>",
      responsibilities: "Design APIs, optimize DB queries, ensure security.",
      qualifications: "Node.js, Express, Mongo/Postgres.",
      experience: "4+ years",
      applyUrl: "https://example.com/apply/data-loop",
      datePosted: "2025-05-12",
      validThrough: "2025-11-30",
    },
    {
      id: "job-3",
      title: "UX Design Intern",
      company: "Creative Labs",
      location: "Bengaluru, IN",
      employmentType: "INTERNSHIP",
      salaryMin: 0,
      salaryMax: 0,
      currency: "INR",
      description: "<p>Assist in product and user research.</p>",
      responsibilities: "Wireframing, prototyping, conducting user interviews.",
      qualifications: "Portfolio of design work.",
      experience: "Student/Recent graduate",
      applyUrl: "mailto:interns@creativelabs.example",
      datePosted: "2025-07-01",
      validThrough: "2025-09-01",
    },
  ];

  function loadJobs() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(sampleJobs));
        return sampleJobs.slice();
      }
      return JSON.parse(raw);
    } catch (e) {
      console.error("Failed to load jobs", e);
      return sampleJobs.slice();
    }
  }

  function saveJobs(jobs) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(jobs));
  }

  function getJobById(id) {
    const jobs = loadJobs();
    return jobs.find((j) => j.id === id);
  }

  /* Jobs Listing */
  function renderJobCard(job) {
    const card = document.createElement("div");
    card.className = "job-card";
    card.innerHTML = `
      <div>
        <h3 class="job-title">${escapeHtml(job.title)}</h3>
        <div class="job-meta">${escapeHtml(job.company)} • ${escapeHtml(
      job.location
    )} • ${escapeHtml(job.employmentType)}</div>
        <div class="job-salary">${formatSalary(job)}</div>
        <p class="job-snippet">${truncate(stripHtml(job.description), 140)}</p>
      </div>
      <div class="actions">
        <a class="btn btn-muted" href="job-details.html?id=${encodeURIComponent(
          job.id
        )}">View</a>
        <a class="btn" href="${job.applyUrl || "#"}" target="_blank">Apply</a>
      </div>
    `;
    return card;
  }

  function renderJobsList(filterText, allowedTypes) {
    const container = document.getElementById("jobs-list");
    const noResults = document.getElementById("no-results");
    if (!container) return;
    const jobs = loadJobs();
    const q = (filterText || "").toLowerCase();
    const filtered = jobs.filter((j) => {
      const matchesType = allowedTypes.includes(j.employmentType);
      const matchesText =
        !q ||
        (j.title + " " + j.location + " " + j.company)
          .toLowerCase()
          .includes(q);
      return matchesType && matchesText;
    });
    container.innerHTML = "";
    if (filtered.length === 0) {
      noResults.hidden = false;
      return;
    }
    noResults.hidden = true;
    filtered.forEach((job) => container.appendChild(renderJobCard(job)));
  }

  function applyJobsPageBindings() {
    const searchInput = document.getElementById("jobs-search");
    const filters = Array.from(document.querySelectorAll(".filter"));
    function update() {
      const q = searchInput ? searchInput.value.trim() : "";
      const allowed = filters.filter((f) => f.checked).map((f) => f.value);
      renderJobsList(q, allowed);
    }
    if (searchInput)
      searchInput.addEventListener("input", debounce(update, 200));
    filters.forEach((f) => f.addEventListener("change", update));
    update();
  }

  /* Job Details */
  function renderJobDetails(id) {
    const el = document.getElementById("job-detail");
    if (!el) return;
    const job = getJobById(id);
    if (!job) {
      el.innerHTML = "<p>Job not found.</p>";
      return;
    }
    const html = `
      <h1>${escapeHtml(job.title)}</h1>
      <div class="job-meta">${escapeHtml(job.company)} • ${escapeHtml(
      job.location
    )} • ${escapeHtml(job.employmentType)}</div>
      <div class="job-salary">${formatSalary(job)}</div>
      <section class="job-section">${job.description}</section>
      <section class="job-section"><h3>Responsibilities</h3><p>${escapeHtml(
        job.responsibilities
      )}</p></section>
      <section class="job-section"><h3>Qualifications</h3><p>${escapeHtml(
        job.qualifications
      )}</p></section>
      <section class="job-section"><h3>Experience</h3><p>${escapeHtml(
        job.experience
      )}</p></section>
      <section class="job-section"><h3>How to Apply</h3><p><a href="${escapeAttr(
        job.applyUrl || "#"
      )}" target="_blank">Apply Now</a></p></section>
    `;
    el.innerHTML = html;
    // Generate dynamic JSON-LD for this job
    insertJobJsonLd(job);
  }

  function insertJobJsonLd(job) {
    // Remove any previously inserted dynamic ld
    const existing = document.getElementById("dynamic-job-ld");
    if (existing) existing.remove();

    const ld = {
      "@context": "https://schema.org/",
      "@type": "JobPosting",
      title: job.title,
      description: job.description.replace(/"/g, '"'),
      datePosted: job.datePosted || new Date().toISOString().slice(0, 10),
      validThrough: job.validThrough || null,
      employmentType: job.employmentType,
      hiringOrganization: {
        "@type": "Organization",
        name: job.company,
      },
      jobLocation: {
        "@type": "Place",
        address: {
          "@type": "PostalAddress",
          addressLocality: job.location,
          addressCountry: "US",
        },
      },
      baseSalary: {
        "@type": "MonetaryAmount",
        currency: job.currency || "USD",
        value: {
          "@type": "QuantitativeValue",
          minValue: job.salaryMin || 0,
          maxValue: job.salaryMax || 0,
          unitText: "YEAR",
        },
      },
    };

    // Remove nulls
    if (!ld.validThrough) delete ld.validThrough;

    const script = document.createElement("script");
    script.type = "application/ld+json";
    script.id = "dynamic-job-ld";
    script.text = JSON.stringify(ld, null, 2);
    document.head.appendChild(script);
  }

  /* Post Job Page */
  function applyPostJobBindings() {
    const form = document.getElementById("post-job-form");
    if (!form) return;
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      const data = new FormData(form);
      const job = {
        id: "job-" + Date.now(),
        title: data.get("title") || "",
        company: data.get("company") || "",
        location: data.get("location") || "",
        employmentType: data.get("employmentType") || "FULL_TIME",
        salaryMin: Number(data.get("salaryMin") || 0),
        salaryMax: Number(data.get("salaryMax") || 0),
        currency: "USD",
        description: escapeHtml(data.get("description") || ""),
        responsibilities: data.get("responsibilities") || "",
        qualifications: data.get("qualifications") || "",
        experience: data.get("experience") || "",
        applyUrl: data.get("applyUrl") || "",
        datePosted:
          data.get("datePosted") || new Date().toISOString().slice(0, 10),
        validThrough: data.get("validThrough") || "",
      };
      const jobs = loadJobs();
      jobs.unshift(job);
      saveJobs(jobs);
      // Redirect to jobs with success quick param
      window.location.href = "jobs.html?q=" + encodeURIComponent(job.title);
    });
  }

  /* Utilities */
  function stripHtml(html) {
    return html ? html.replace(/<[^>]+>/g, "") : "";
  }
  function truncate(s, n) {
    return s.length > n ? s.slice(0, n - 1) + "…" : s;
  }
  function escapeHtml(s) {
    if (!s) return "";
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }
  function escapeAttr(s) {
    if (!s) return "#";
    return String(s).replace(/"/g, "&quot;").replace(/</g, "&lt;");
  }
  function formatSalary(job) {
    if (!job.salaryMin && !job.salaryMax)
      return '<span class="muted">Salary not disclosed</span>';
    const min = new Intl.NumberFormat().format(job.salaryMin);
    const max = new Intl.NumberFormat().format(job.salaryMax);
    return `${job.currency || "USD"} ${min} - ${max}`;
  }

  function debounce(fn, ms) {
    let t;
    return (...a) => {
      clearTimeout(t);
      t = setTimeout(() => fn(...a), ms);
    };
  }

  /* Page init logic */
  document.addEventListener("DOMContentLoaded", function () {
    // Ensure jobs seeded
    loadJobs();
    applyPostJobBindings();

    if (document.getElementById("jobs-list")) {
      applyJobsPageBindings();
    }
    const detailEl = document.getElementById("job-detail");
    if (detailEl) {
      const params = new URLSearchParams(location.search);
      const id = params.get("id");
      if (id) renderJobDetails(id);
      else {
        // if no id, try first job
        const jobs = loadJobs();
        if (jobs && jobs.length) renderJobDetails(jobs[0].id);
      }
    }

    // Responsive nav toggle
    const navToggle = document.querySelector(".nav-toggle");
    const mainNav = document.getElementById("main-nav");
    if (navToggle && mainNav) {
      navToggle.addEventListener("click", function () {
        const opened = mainNav.classList.toggle("open");
        navToggle.setAttribute("aria-expanded", opened ? "true" : "false");
      });
      // close nav when a link is clicked (mobile)
      Array.from(mainNav.querySelectorAll("a")).forEach((a) =>
        a.addEventListener("click", function () {
          if (mainNav.classList.contains("open")) {
            mainNav.classList.remove("open");
            navToggle.setAttribute("aria-expanded", "false");
          }
        })
      );
    }
  });

  // expose some helpers for dev console
  window.jobshub = { loadJobs, saveJobs, getJobById };
})();
