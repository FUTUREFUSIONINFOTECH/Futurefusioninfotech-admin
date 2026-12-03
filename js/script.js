// Mobile Menu Toggle
const mobileToggle = document.getElementById('mobileToggle');
const navbar = document.getElementById('navbar');

if (mobileToggle && navbar) {
  mobileToggle.addEventListener('click', () => {
    const isOpen = navbar.classList.toggle('open');
    mobileToggle.setAttribute('aria-expanded', String(isOpen));
  });

  navbar.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
      navbar.classList.remove('open');
      mobileToggle.setAttribute('aria-expanded', 'false');
    });
  });
}

// Highlight active header link based on current page
(function highlightCurrentPage() {
  const path = window.location.pathname;
  const page = path === '/' || path === '' ? 'index.html' : path.split('/').pop();
  const normalizedPage = page.endsWith('.html') ? page : `${page}.html`;

  document.querySelectorAll('.nav-links a').forEach(link => {
    const href = link.getAttribute('href');
    if (href === normalizedPage || (normalizedPage === 'index.html' && href === 'index.html')) {
      link.classList.add('active');
    } else {
      link.classList.remove('active');
    }
  });
})();

// Pre-select Service on Contact Page via URL query parameter (?service=...)
(function preselectServiceFromUrl() {
  const selectEl = document.getElementById('serviceSelect');
  if (!selectEl) return;

  const params = new URLSearchParams(window.location.search);
  const serviceParam = params.get('service');
  if (!serviceParam) return;

  const options = Array.from(selectEl.options);
  const match = options.find(opt => opt.value.toLowerCase() === serviceParam.toLowerCase());
  if (match) {
    selectEl.value = match.value;
  }
})();

// Interactive Service Category Filter (services.html)
(function initServiceFilters() {
  const filterBtns = document.querySelectorAll('.service-filter-btn');
  const serviceCards = document.querySelectorAll('.service-card[data-category]');
  if (!filterBtns.length || !serviceCards.length) return;

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const category = btn.getAttribute('data-filter');
      serviceCards.forEach(card => {
        if (category === 'all' || card.getAttribute('data-category') === category) {
          card.style.display = 'flex';
        } else {
          card.style.display = 'none';
        }
      });
    });
  });
})();

// Interactive Industry Filter & Search (industries.html)
(function initIndustryFilters() {
  const filterBtns = document.querySelectorAll('.industry-filter-btn');
  const searchInput = document.getElementById('industrySearch');
  const industryCards = document.querySelectorAll('.industry-card[data-sector]');
  const countEl = document.getElementById('industriesCount');
  const emptyEl = document.getElementById('industriesEmpty');

  if (!industryCards.length) return;

  let activeSector = 'all';

  function applyIndustryFilter() {
    const query = (searchInput ? searchInput.value : '').trim().toLowerCase();
    let visibleCount = 0;

    industryCards.forEach(card => {
      const sector = card.getAttribute('data-sector') || '';
      const text = card.textContent.toLowerCase();
      const matchesSector = activeSector === 'all' || sector === activeSector;
      const matchesQuery = !query || text.includes(query);

      if (matchesSector && matchesQuery) {
        card.style.display = 'flex';
        visibleCount += 1;
      } else {
        card.style.display = 'none';
      }
    });

    if (countEl) {
      countEl.textContent = `Showing ${visibleCount} of ${industryCards.length} sectors`;
    }

    if (emptyEl) {
      emptyEl.style.display = visibleCount === 0 ? 'block' : 'none';
    }
  }

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeSector = btn.getAttribute('data-sector') || 'all';
      applyIndustryFilter();
    });
  });

  if (searchInput) {
    searchInput.addEventListener('input', applyIndustryFilter);
  }
})();

// FormSubmit AJAX - No page redirect
function connectFormSubmit(formId, successId) {
  const form = document.getElementById(formId);
  const success = document.getElementById(successId);

  if (!form || !success) return;

  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    if (!form.reportValidity()) return;

    const submitButton = form.querySelector('button[type="submit"]');
    if (!submitButton) return;

    const originalButtonText = submitButton.innerHTML;
    submitButton.disabled = true;
    submitButton.textContent = 'Sending...';

    success.classList.remove('form-error');
    success.style.display = 'block';
    success.textContent = 'Sending your enquiry. Please wait...';

    try {
      const formData = Object.fromEntries(new FormData(form).entries());

      const response = await fetch('https://formsubmit.co/ajax/futurefusioninfotech@gmail.com', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify(formData)
      });

      const result = await response.json();

      if (!response.ok || String(result.success).toLowerCase() !== 'true') {
        throw new Error(result.message || 'Unable to submit your enquiry.');
      }

      success.textContent = 'Thank you! Your enquiry has been submitted successfully. We will contact you shortly.';
      form.reset();
    } catch (error) {
      console.error('Form submission error:', error);
      success.classList.add('form-error');
      success.textContent = 'Sorry! Unable to submit your enquiry right now. Please contact us at futurefusioninfotech@gmail.com or +91 95005 53499.';
    } finally {
      submitButton.disabled = false;
      submitButton.innerHTML = originalButtonText;
    }
  });
}

connectFormSubmit('contactForm', 'formSuccess');
connectFormSubmit('businessEnquiryForm', 'businessFormSuccess');
