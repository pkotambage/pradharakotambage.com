// Shared, progressively enhanced navigation.
// Original HTML links remain readable if JavaScript is disabled.
const menuToggle = document.querySelector('.menu-toggle');
const siteNav = document.querySelector('.site-nav');

if (siteNav && menuToggle) {
  const isSinhala = document.documentElement.lang.toLowerCase().startsWith('si');
  const currentPath = window.location.pathname.replace(/index\.html$/, '');
  const original = Array.from(siteNav.querySelectorAll(':scope > a'));
  const pathOf = (anchor) => {
    try { return new URL(anchor.getAttribute('href'), window.location.href).pathname.replace(/index\.html$/, ''); }
    catch (_) { return ''; }
  };
  const find = (match) => original.find((a) => match(pathOf(a)));
  const home = find((p) => p === '/');
  const about = find((p) => p === '/about/');
  const guides = find((p) => p === '/legal-guides/');
  const lawInPractice = find((p) => p === '/law-in-practice/');
  const dispute = find((p) => p === '/dispute-resolution/' || p === '/si/dispute-resolution/');
  const contact = find((p) => p === '/contact/');

  // Keep every existing top-level link as the no-script fallback.
  if (home && about && guides && lawInPractice && dispute && contact) {
    const closedMenus = [];
    const closeSubmenus = (except) => {
      closedMenus.forEach(({ group, button, panel }) => {
        if (group === except) return;
        group.classList.remove('is-open');
        button.setAttribute('aria-expanded', 'false');
        panel.hidden = true;
      });
    };

    function addDropdown(anchor, id, items, name) {
      const group = document.createElement('div');
      group.className = 'nav-group';
      // The whole label (including its visible chevron) is now one control.
      // The original HTML anchor remains the no-JavaScript fallback.
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'nav-parent-button';
      button.setAttribute('aria-expanded', 'false');
      button.setAttribute('aria-controls', id);
      button.setAttribute('aria-label', isSinhala ? name + ' උප මෙනුව' : name + ' menu');
      const label = document.createElement('span');
      label.textContent = name;
      const chevron = document.createElement('span');
      chevron.className = 'nav-chevron';
      chevron.setAttribute('aria-hidden', 'true');
      button.append(label, chevron);
      if (anchor.classList.contains('active')) button.classList.add('active');

      const panel = document.createElement('div');
      panel.className = 'nav-submenu';
      panel.id = id;
      panel.hidden = true;
      items.forEach(([text, href], index) => {
        const link = document.createElement('a');
        link.href = href;
        link.textContent = text;
        if (index === 0) link.classList.add('nav-submenu-overview');
        // Make the two discovery routes clear and separate from topic shortcuts.
        if (id === 'nav-legal-guides-submenu' && index === 1) link.classList.add('nav-submenu-directory');
        if (id === 'nav-legal-guides-submenu' && index === 2) link.classList.add('nav-submenu-topics-start');
        if (currentPath === href) {
          link.classList.add('active');
          link.setAttribute('aria-current', 'page');
        }
        panel.append(link);
      });
      group.append(button, panel);
      closedMenus.push({ group, button, panel });
      button.addEventListener('click', () => {
        const opening = panel.hidden;
        closeSubmenus();
        panel.hidden = !opening;
        group.classList.toggle('is-open', opening);
        button.setAttribute('aria-expanded', String(opening));
        if (opening) closeSearch();
      });
      return group;
    }

    const prefix = isSinhala ? '/si' : '';
    const disputeRoot = prefix + '/dispute-resolution/';
    const guideItems = [
      [isSinhala ? 'නීති විෂය අනුව සොයන්න' : 'Explore by Legal Topic', '/legal-guides/'],
      [isSinhala ? 'සියලු ලිපි සොයන්න' : 'Search All Articles', '/legal-guides/all/'],
      [isSinhala ? 'සිවිල් නඩු / Civil Litigation' : 'Civil Litigation', '/legal-guides/topics/civil-litigation/'],
      [isSinhala ? 'පවුල් නීතිය / Family Law' : 'Family Law', '/legal-guides/topics/family-personal-law/'],
      [isSinhala ? 'උරුමය හා දේපළ අනුප්‍රාප්තිය / Inheritance & Succession' : 'Inheritance & Succession', '/legal-guides/topics/inheritance-succession/'],
      [isSinhala ? 'ඉඩම් හා දේපළ / Land & Property' : 'Land & Property', '/legal-guides/topics/land-property/'],
      [isSinhala ? 'ගිවිසුම් හා මුදල් අයකර ගැනීම' : 'Contracts & Recovery', '/legal-guides/topics/contracts-recovery/'],
      [isSinhala ? 'නීති සම්පත් / Legal Resources' : 'Legal Resources', '/legal-resources/']
    ];
    const disputeItems = [
      [isSinhala ? 'සියලු ආරවුල් නිරාකරණ ලිපි' : 'Dispute Resolution Overview', disputeRoot],
      [isSinhala ? 'සමථකරණය යනු කුමක්ද?' : 'What Is Mediation?', disputeRoot + 'what-is-mediation/'],
      [isSinhala ? 'සමථකරණයකට සූදානම් වීම' : 'Preparing for Mediation', disputeRoot + 'preparing-for-mediation/'],
      [isSinhala ? '2026 සිවිල් හා වාණිජ සමථකරණ පනත' : 'Civil & Commercial Mediation Act', disputeRoot + 'civil-commercial-mediation-act-sri-lanka/'],
      [isSinhala ? 'සහාය සහිත සාකච්ඡාවක් ලෙස සමථකරණය' : 'Mediation Is Assisted Negotiation', disputeRoot + 'mediation-assisted-negotiation/']
    ];
    if (currentPath.startsWith('/legal-guides/') || currentPath.startsWith('/legal-resources/')) {
      guides.classList.add('active');
    }
    if (currentPath.startsWith('/law-in-practice/')) {
      lawInPractice.classList.add('active');
    }
    lawInPractice.classList.add('nav-law-in-practice');
    lawInPractice.title = 'Law in Practice | නීතිය ප්‍රායෝගිකව';
    if (currentPath.startsWith('/dispute-resolution/') || currentPath.startsWith('/si/dispute-resolution/')) {
      dispute.classList.add('active');
    }

    const guidesMenu = addDropdown(guides, 'nav-legal-guides-submenu', guideItems, isSinhala ? 'නීති ලිපි' : 'Legal Guides');
    const disputeMenu = addDropdown(dispute, 'nav-dispute-resolution-submenu', disputeItems, isSinhala ? 'ආරවුල් නිරාකරණය' : 'Dispute Resolution');

    const searchControl = document.createElement('div');
    searchControl.className = 'site-search-control';
    const searchButton = document.createElement('button');
    searchButton.type = 'button';
    searchButton.className = 'site-search-toggle';
    searchButton.setAttribute('aria-expanded', 'false');
    searchButton.setAttribute('aria-controls', 'site-search-panel');
    searchButton.setAttribute('aria-label', isSinhala ? 'ලිපි සොයන්න' : 'Search articles');
    searchButton.title = isSinhala ? 'ලිපි සොයන්න' : 'Search articles';
    searchButton.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="10.8" cy="10.8" r="7.3"></circle><path d="m16.3 16.3 5 5"></path></svg><span class="site-search-toggle-label">' + (isSinhala ? 'ලිපි සොයන්න' : 'Search articles') + '</span>';

    const searchPanel = document.createElement('form');
    searchPanel.id = 'site-search-panel';
    searchPanel.className = 'site-search-panel';
    searchPanel.setAttribute('role', 'search');
    searchPanel.setAttribute('aria-label', isSinhala ? 'නීති ලිපි සෙවීම' : 'Search legal articles');
    searchPanel.action = '/legal-guides/all/';
    searchPanel.method = 'get';
    searchPanel.hidden = true;
    const searchLabel = document.createElement('label');
    searchLabel.htmlFor = 'site-search-query';
    searchLabel.textContent = isSinhala ? 'සිංහල හෝ ඉංග්‍රීසි ලිපි සොයන්න' : 'Find English or Sinhala articles';
    const searchRow = document.createElement('div');
    searchRow.className = 'site-search-row';
    const searchInput = document.createElement('input');
    searchInput.id = 'site-search-query';
    searchInput.type = 'search';
    searchInput.name = 'q';
    searchInput.autocomplete = 'off';
    searchInput.maxLength = 150;
    searchInput.required = true;
    searchInput.placeholder = 'Search articles / ලිපි සොයන්න';
    const submitButton = document.createElement('button');
    submitButton.type = 'submit';
    submitButton.textContent = isSinhala ? 'සොයන්න' : 'Search';
    searchRow.append(searchInput, submitButton);
    searchPanel.append(searchLabel, searchRow);
    searchControl.append(searchButton, searchPanel);

    function closeSearch(returnFocus = false) {
      const wasOpen = !searchPanel.hidden;
      searchPanel.hidden = true;
      searchButton.setAttribute('aria-expanded', 'false');
      searchControl.classList.remove('is-open');
      if (returnFocus && wasOpen) searchButton.focus();
    }
    searchButton.addEventListener('click', () => {
      const opening = searchPanel.hidden;
      closeSubmenus();
      searchPanel.hidden = !opening;
      searchButton.setAttribute('aria-expanded', String(opening));
      searchControl.classList.toggle('is-open', opening);
      if (opening) searchInput.focus();
    });

    // Six primary items, including a dedicated Law in Practice tab, plus search.
    const mediation = document.createElement('a');
    mediation.href = isSinhala ? '/si/mediation/' : '/mediation/';
    mediation.textContent = isSinhala ? 'සමථකරණය' : 'Mediation';
    if (currentPath.startsWith('/mediation/') || currentPath.startsWith('/si/mediation/')) {
      mediation.classList.add('active');
      mediation.setAttribute('aria-current', 'page');
    }
    about.classList.add('nav-support-start');
    siteNav.replaceChildren(home, guidesMenu, lawInPractice, disputeMenu, mediation, about, contact, searchControl);
    siteNav.classList.add('nav-enhanced');
    menuToggle.classList.add('nav-toggle-enhanced');
    const mobileMenu = window.matchMedia('(max-width: 1100px)');
    function setMobileMenu(open, returnFocus = false) {
      siteNav.classList.toggle('open', open);
      menuToggle.setAttribute('aria-expanded', String(open));
      menuToggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
      if (!open) {
        closeSubmenus();
        closeSearch();
      }
      if (returnFocus) menuToggle.focus();
    }
    menuToggle.addEventListener('click', () => {
      setMobileMenu(!siteNav.classList.contains('open'));
    });
    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      const openedSubmenu = closedMenus.find(({ panel }) => !panel.hidden);
      if (!searchPanel.hidden) {
        event.preventDefault();
        closeSearch(true);
      } else if (openedSubmenu) {
        event.preventDefault();
        closeSubmenus();
        openedSubmenu.button.focus();
      } else if (mobileMenu.matches && siteNav.classList.contains('open')) {
        event.preventDefault();
        setMobileMenu(false, true);
      }
    });
    document.addEventListener('pointerdown', (event) => {
      if (!siteNav.contains(event.target)) {
        closeSubmenus();
        closeSearch();
      }
    });
    document.addEventListener('focusin', (event) => {
      if (!siteNav.contains(event.target)) {
        closeSubmenus();
        closeSearch();
        if (mobileMenu.matches && event.target !== menuToggle) setMobileMenu(false);
        return;
      }
      if (!searchControl.contains(event.target)) closeSearch();
      const focusedGroup = closedMenus.find(({ group }) => group.contains(event.target));
      if (focusedGroup) closeSubmenus(focusedGroup.group);
      else closeSubmenus();
    });
    // A viewport change can hide the focused desktop navigation and cause
    // the browser to drop focus before the mobile media query fires again.
    // Remember whether focus was inside that menu to restore it safely.
    let desktopMenuHadFocus = false;
    mobileMenu.addEventListener('change', () => {
      const focusInMenu = siteNav.contains(document.activeElement);
      const returnFocus = mobileMenu.matches && (focusInMenu || desktopMenuHadFocus);
      desktopMenuHadFocus = !mobileMenu.matches && focusInMenu;
      setMobileMenu(false, returnFocus);
    });
  }
}

// Keep professional social profiles in a dedicated, accessible footer row.
document.querySelectorAll('.site-footer').forEach((footer) => {
  if (footer.querySelector('.social-links')) return;
  const links = footer.querySelector('.footer-links');
  // Remove legacy inline social anchors and their preceding separators, if present.
  if (links) links.querySelectorAll('a.facebook-footer-link, a.linkedin-footer-link, a[href*="facebook.com/lawinpractice.lk"], a[href*="linkedin.com/in/pradhara-kotambage/"], a[href="https://x.com/PradharaK"]').forEach((link) => {
    const previous = link.previousElementSibling;
    if (previous && previous.tagName === 'SPAN' && previous.textContent.trim() === '·') previous.remove();
    link.remove();
  });
  const wrapper = document.createElement('div');
  wrapper.innerHTML = "<nav class=\"social-links\" aria-label=\"Social media\"><a class=\"social-link social-linkedin\" href=\"https://www.linkedin.com/in/pradhara-kotambage/\" target=\"_blank\" rel=\"noopener noreferrer\" aria-label=\"Pradhara Kotambage on LinkedIn (opens in a new tab)\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M4.98 3.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5ZM3 10h4v11H3zm7 0h4v1.5c.8-1.1 2-1.8 3.5-1.8 3.2 0 4.5 2 4.5 5.1V21h-4v-5.5c0-1.6-.5-2.4-1.8-2.4-1.4 0-2.2 1-2.2 2.4V21h-4z\"/></svg><span>LinkedIn</span></a><a class=\"social-link social-facebook\" href=\"https://www.facebook.com/lawinpractice.lk\" target=\"_blank\" rel=\"noopener noreferrer\" aria-label=\"Law in Practice on Facebook (opens in a new tab)\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M14 8.5V7c0-.7.5-1 1.2-1H17V3h-2.6C11.7 3 10 4.6 10 7.1v1.4H7V12h3v9h4v-9h2.7l.5-3.5H14Z\"/></svg><span>Facebook</span></a><a class=\"social-link social-x\" href=\"https://x.com/PradharaK\" target=\"_blank\" rel=\"noopener noreferrer\" aria-label=\"Pradhara Kotambage on X (Twitter) (opens in a new tab)\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.64 7.584H.47l8.6-9.835L0 1.154h7.594l5.243 6.932 6.064-6.933Zm-1.29 19.491h2.04L6.488 3.24H4.298l13.313 17.404Z\"/></svg><span>X</span></a></nav>";
  const social = wrapper.firstElementChild;
  if (links) links.after(social);
  else (footer.querySelector('.disclaimer') || footer).append(social);
});

// Optional GA4: no Google script or analytics request before an explicit choice.
(() => {
  const measurementId = 'G-WNM4XQ40B7';
  const storageKey = 'pk-analytics-choice-v1';
  const maxAge = 180 * 24 * 60 * 60 * 1000;
  let started = false;
  let choice = null;
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (saved && ['allow', 'deny'].includes(saved.value) && Date.now() - saved.time < maxAge) choice = saved.value;
  } catch (_) { /* Storage is optional; a fresh choice is required when unavailable. */ }
  window['ga-disable-' + measurementId] = choice !== 'allow';

  function startAnalytics() {
    if (started) return;
    // Keep development and preview traffic out of the production property.
    if (!['pradharakotambage.com', 'www.pradharakotambage.com'].includes(location.hostname)) return;
    started = true;
    window['ga-disable-' + measurementId] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('consent', 'default', {
      analytics_storage: 'granted', ad_storage: 'denied',
      ad_user_data: 'denied', ad_personalization: 'denied'
    });
    window.gtag('js', new Date());
    let referrer = '';
    try { referrer = new URL(document.referrer).origin + '/'; } catch (_) {}
    // Only conventional, non-personal campaign labels survive URL sanitisation.
    const campaign = {};
    const query = new URLSearchParams(location.search);
    [['utm_source', 'campaign_source'], ['utm_medium', 'campaign_medium'], ['utm_campaign', 'campaign_name']].forEach(([key, field]) => {
      const value = query.get(key);
      if (value && /^[a-zA-Z0-9_-]{1,100}$/.test(value)) campaign[field] = value;
    });
    window.gtag('config', measurementId, {
      ...campaign,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      page_location: location.origin + location.pathname,
      page_referrer: referrer,
      cookie_expires: 15552000,
      cookie_update: false
    });
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + measurementId;
    document.head.append(script);
  }

  function clearAnalyticsCookies() {
    document.cookie.split(';').forEach((cookie) => {
      const name = cookie.split('=')[0].trim();
      if (name !== '_ga' && !name.startsWith('_ga_')) return;
      ['', location.hostname, '.' + location.hostname, 'pradharakotambage.com', '.pradharakotambage.com'].forEach((domain) => {
        document.cookie = name + '=; Max-Age=0; path=/; SameSite=Lax' + (domain ? '; domain=' + domain : '');
      });
    });
  }

  const sinhala = document.documentElement.lang.toLowerCase().startsWith('si');
  const panel = document.createElement('section');
  panel.className = 'analytics-choice';
  panel.setAttribute('aria-label', sinhala ? 'වෙබ් අඩවි විශ්ලේෂණ සැකසුම්' : 'Analytics preferences');
  panel.hidden = choice !== null;
  panel.innerHTML = sinhala
    ? '<p><strong>වෙබ් අඩවි භාවිතය පිළිබඳ විශ්ලේෂණය</strong><br>ඔබ අවසර දුන්නොත් පමණක්, මෙම වෙබ් අඩවිය භාවිත කරන ආකාරය තේරුම් ගැනීමට Google Analytics භාවිත කරමු. ඔබගේ තේරීම පසුව වෙනස් කළ හැක. <a href="/privacy/">රහස්‍යතා තොරතුරු (English)</a></p>'
    : '<p><strong>Optional website analytics</strong><br>With your permission, we use Google Analytics to understand how this website is used. You can change your choice at any time. <a href="/privacy/">Privacy details</a></p>';
  const actions = document.createElement('div');
  actions.className = 'analytics-actions';
  const settingsButtons = [];
  function saveChoice(value) {
    const wasStarted = started;
    choice = value;
    try { localStorage.setItem(storageKey, JSON.stringify({ value, time: Date.now() })); } catch (_) {}
    panel.hidden = true;
    if (value === 'allow') startAnalytics();
    else {
      window['ga-disable-' + measurementId] = true;
      clearAnalyticsCookies();
      if (wasStarted) { location.reload(); return; }
    }
    settingsButtons[0]?.focus();
  }
  [['deny', sinhala ? 'අවසර නොදෙන්න' : 'Decline analytics'], ['allow', sinhala ? 'අවසර දෙන්න' : 'Allow analytics']].forEach(([value, label]) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.addEventListener('click', () => saveChoice(value));
    actions.append(button);
  });
  panel.append(actions);
  document.body.append(panel);
  document.querySelectorAll('.site-footer').forEach((footer) => {
    const links = footer.querySelector('.footer-links') || footer;
    const separator = document.createElement('span');
    separator.textContent = '·';
    separator.setAttribute('aria-hidden', 'true');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'analytics-settings';
    button.textContent = sinhala ? 'විශ්ලේෂණ සැකසුම්' : 'Analytics settings';
    button.addEventListener('click', () => { panel.hidden = false; actions.querySelector('button').focus(); });
    settingsButtons.push(button);
    links.append(separator, button);
  });
  window.addEventListener('storage', (event) => {
    if (event.key === storageKey || event.key === null) {
      window['ga-disable-' + measurementId] = true;
      location.reload();
    }
  });
  if (choice === 'allow') startAnalytics();
  else clearAnalyticsCookies();
})();

// Consistent professional designation in shared footers and existing author biographies.
document.querySelectorAll(".site-footer .footer-title").forEach((el) => {
  if (el.textContent.includes("IMC Certified Professional Mediator")) return;
  const credential = document.createElement("span");
  credential.style.display = "block";
  credential.lang = "en";
  credential.textContent = "IMC Certified Professional Mediator";
  el.append(credential);
});

// Add the SME resource centre to mediation subnavigation on older pages.
document.querySelectorAll('.med-nav').forEach((nav) => {
  if (nav.querySelector('a[href="/mediation/sme/"],a[href="/si/mediation/sme/"]')) return;
  const explore = nav.querySelector('a[href="/mediation/explore/"],a[href="/si/mediation/explore/"]');
  if (!explore) return;
  const si = document.documentElement.lang.toLowerCase().startsWith('si');
  const link = document.createElement('a');
  link.href = si ? '/si/mediation/sme/' : '/mediation/sme/';
  link.textContent = si ? 'ව්‍යාපාර හා SMEs' : 'Businesses & SMEs';
  // The mediator profile switches both languages without navigating to another page.
  if (nav.querySelector('[data-profile-lang]')) {
    const update = () => {
      const current = document.querySelector('[data-profile-choice][aria-pressed="true"]')?.dataset.profileChoice;
      link.href = current === 'si' ? '/si/mediation/sme/' : '/mediation/sme/';
      link.textContent = current === 'si' ? 'ව්‍යාපාර හා SMEs' : 'Businesses & SMEs';
    };
    document.querySelectorAll('[data-profile-choice]').forEach((button) => button.addEventListener('click', update));
    update();
  }
  explore.after(link);
});

/* Website 3.0 — progressively enhanced article reading controls. */
(() => {
  const main=document.querySelector('.article-main'), article=main?.querySelector('.article-content');
  if(!main || !article || main.querySelector('.pk-share')) return;
  const si=document.documentElement.lang.toLowerCase().startsWith('si');
  const shell=main.querySelector('.article-shell') || article;
  const url=document.querySelector('link[rel=canonical]')?.href || location.href.split('#')[0];
  const css=document.createElement('style');
  css.textContent=`
  .article-main .pk-share{margin:0 auto 24px;text-align:center;color:#193348;font:600 16px/1.55 system-ui,sans-serif}
  .article-main .pk-share-end{margin:36px auto 28px;background:#fffcf4;border:1px solid #d5b778;border-radius:15px;padding:24px 10px}
  .pk-share-end strong{display:block;font:700 1.4rem/1.5 Georgia,serif}
  .pk-share-end .pk-invite{display:block;margin:6px auto 16px;font-size:15px;font-weight:400}
  .pk-row{display:flex;justify-content:center;gap:clamp(4px,2vw,18px);flex-wrap:wrap;margin-top:12px}
  .article-main .pk-row :is(a,button){display:flex;align-items:center;flex-direction:column;gap:6px;color:#193348;text-decoration:none;background:none;box-shadow:none;border:0;padding:0;margin:0;cursor:pointer;font:600 12px/1.5 system-ui,sans-serif;min-width:48px}
  .pk-row svg{display:block;box-sizing:border-box;width:44px;height:44px;padding:9px;border-radius:50%;fill:white;box-shadow:0 2px 5px #16334b22}
  .pk-row :focus-visible{outline:2px solid #193348;outline-offset:4px}
  .pk-row :is(a,button):hover svg{filter:brightness(.9);box-shadow:0 3px 8px #16334b44}
  .pk-share [role=status]:not(:empty){display:block;margin-top:10px;font-size:14px}
  @media(max-width:420px){.pk-row{gap:4px}.article-main .pk-row :is(a,button){font-size:11px;min-width:44px;max-width:64px}}
  @media print{.article-main .pk-share{display:none}}
  `;
  document.head.append(css);
  const channels=[
    ['WhatsApp','#0ba958','https://wa.me/?text=', '<path fill="none" stroke="white" stroke-width="1.8" d="M4 17a9.5 9.5 0 1 1 3.5 3.5L2.5 22z"/><path d="M8 6.8q-2.2 1.7-.5 4.7 2.4 4.2 7 5.5 3 .6 3.2-2.6l-3-1.5-1.5 1.6q-2.5-1.1-3.7-3.6l1.2-1.4-1.2-2.8z"/>'],
    ['LinkedIn','var(--social-linkedin, #0a66c2)','https://www.linkedin.com/sharing/share-offsite/?url=', '<path d="M4.98 3.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5ZM3 10h4v11H3zm7 0h4v1.5c.8-1.1 2-1.8 3.5-1.8 3.2 0 4.5 2 4.5 5.1V21h-4v-5.5c0-1.6-.5-2.4-1.8-2.4-1.4 0-2.2 1-2.2 2.4V21h-4z"/>'],
    ['Facebook','var(--social-facebook, #0866c6)','https://www.facebook.com/sharer/sharer.php?u=', '<path d="M14 8.5V7c0-.7.5-1 1.2-1H17V3h-2.6C11.7 3 10 4.6 10 7.1v1.4H7V12h3v9h4v-9h2.7l.5-3.5H14Z"/>'],
    [si?'පිටපත් කරන්න':'Copy link','#193348','', '<path fill="none" stroke="white" stroke-linecap="round" stroke-width="2.2" d="M9 15l6-6m-5-2 3-3a5 5 0 0 1 7 7l-3 3m-3 3-3 3a5 5 0 0 1-7-7l3-3"/>']
  ];
  function sharing(end){
    const box=document.createElement('aside');
    box.className=end?'pk-share pk-share-end':'pk-share';
    const label=si?'මෙම ලිපිය බෙදාගන්න':'Share this article';
    box.setAttribute('aria-label',label);
    const heading=document.createElement('strong');
    heading.textContent=end?(si?'මෙම ලිපිය ඔබට ප්‍රයෝජනවත් වූවාද?':'Found this article helpful?'):label;
    box.append(heading);
    if(end){
      const invite=document.createElement('span');
      invite.className='pk-invite';
      invite.textContent=si?'මෙම ලිපිය කියවීමෙන් ප්‍රයෝජනයක් ලැබිය හැකි අයෙකු සමඟ එය බෙදාගන්න.':'Share it with someone who may benefit from reading it.';
      box.append(invite);
    }
    const row=document.createElement('div'), status=document.createElement('span');
    row.className='pk-row';
    status.setAttribute('role','status');
    for(const [name,color,base,icon] of channels){
      const item=document.createElement(base?'a':'button');
      item.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" style="background:'+color+'">'+icon+'</svg>';
      item.append(name);
      if(base){
        item.href=base+encodeURIComponent(url);
        item.target='_blank';
        item.rel='noopener noreferrer';
        item.title=si?name+' හරහා බෙදාගන්න':'Share via '+name;
      }else{
        item.type='button';
        item.title=si?'සබැඳිය පිටපත් කරන්න':name;
        item.addEventListener('click',async()=>{
          try{
            await navigator.clipboard.writeText(url);
            status.textContent=si?'සබැඳිය පිටපත් කරන ලදී.':'Link copied.';
          }catch{window.prompt(item.title,url);}
        });
      }
      item.setAttribute('aria-label',item.title);
      row.append(item);
    }
    box.append(row,status);
    return box;
  }
  const tools=sharing(false);
  article.before(tools);
  const end=article.querySelector(':scope > :is(.author-note,.article-disclaimer,.article-back)') ||
    [...article.children].find(el=>/^Disclaimer:/i.test(el.textContent.trim()));
  article.insertBefore(sharing(true),end||null);
  // Only primary headings in the article body; leave nested callouts and finishing blocks untouched.
  const headings=[...article.querySelectorAll(':scope > h2')].filter(h=>h.textContent.trim());
  if(headings.length<3)return;
  const toc=document.createElement('details');toc.className='v3-article-toc';toc.open=true;
  const summary=document.createElement('summary');summary.textContent=si?'මෙම ලිපියේ අන්තර්ගතය':'In this guide';toc.append(summary);
  const list=document.createElement('ol');
  headings.forEach((h,i)=>{
    if(!h.id){let id='guide-section-'+(i+1);while(document.getElementById(id))id+='-a';h.id=id;}
    const li=document.createElement('li'), a=document.createElement('a');a.href='#'+encodeURIComponent(h.id);a.textContent=h.textContent.trim();li.append(a);list.append(li);
  });
  toc.append(list);tools.after(toc);
})();



// Keep the mediation menu visible through the footer, outside main's sticky boundary.
{
  const bar = document.querySelector('.v3-mediation main > .med-nav-shell');
  const header = document.querySelector('.site-header');
  if (bar && header) {
    bar.parentElement.before(bar);
    Object.assign(bar.style, { position: 'sticky', zIndex: '20', overflowY: 'auto' });
    const updateOffsets = () => {
      const top = header.offsetHeight;
      bar.style.top = top + 'px';
      bar.style.maxHeight = 'max(90px, 65vh - ' + top + 'px)';
      document.documentElement.style.scrollPaddingTop = (top + bar.offsetHeight + 8) + 'px';
    };
    updateOffsets();
    if ('ResizeObserver' in window) {
      const observer = new ResizeObserver(updateOffsets);
      observer.observe(header);
      observer.observe(bar);
    } else {
      window.addEventListener('resize', updateOffsets);
    }
  }
}
