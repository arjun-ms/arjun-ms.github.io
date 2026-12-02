// Subscribe form handling: Dual background delivery with keepalive
// Ensures both Audienceful (real browser headers) and Google Sheets receive submissions,
// surviving tab closures and avoiding bot-protection blocks.

// const GOOGLE_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbyzizc_QGW_ovOiTOm5FWMH1f8YVoRtVauPKC8M_zJmXb1Cr8I927fgjmynZ4FxKcmX/exec';
const GOOGLE_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbw_qLHGQrltbc4VBAliDN-5Zz3RJ201qbCdYwcYJhLPG_mMqbbOUBv6uoP8-lBBA4S8/exec';
const AUDIENCEFUL_URL = 'https://app.audienceful.com/api/subscribe/MmBamKh8nFJVSJZuQrNPMi/';

// Referral program: same Apps Script endpoint, new action parameter.
const REFERRAL_TOKEN_KEY = 'arjun_referral_token';
const REFERRAL_TOKEN_PATTERN = /^[A-Z0-9]{8}$/;

const SOCIAL_HOSTS = ['x.com', 'twitter.com', 'linkedin.com', 'github.com', 'medium.com'];

function trackEvent(eventName, properties) {
    if (window.posthog && typeof window.posthog.capture === 'function') {
        window.posthog.capture(eventName, properties);
    }
}

function logPostHog(level, message, attributes) {
    const logger = window.posthog?.logger;
    if (logger && typeof logger[level] === 'function') {
        logger[level](message, attributes);
    }
}

function isValidReferralToken(token) {
    return typeof token === 'string' && REFERRAL_TOKEN_PATTERN.test(token.toUpperCase());
}

function generateReferralToken() {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const bytes = new Uint8Array(8);
    if (window.crypto && typeof window.crypto.getRandomValues === 'function') {
        window.crypto.getRandomValues(bytes);
    } else {
        for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
    }
    return Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join('');
}

// Apps Script web apps do not expose CORS headers; JSONP works cross-origin.
function jsonpCall(action, params = {}, timeoutMs = 8000) {
    return new Promise((resolve, reject) => {
        const callbackName = `arjunRef${Math.random().toString(36).slice(2)}`;
        const script = document.createElement('script');
        const query = new URLSearchParams({ action, callback: callbackName, ...params });
        let settled = false;

        const cleanup = () => {
            clearTimeout(timer);
            delete window[callbackName];
            script.remove();
        };
        const timer = setTimeout(() => {
            if (settled) return;
            settled = true;
            cleanup();
            reject(new Error('Referral service timed out'));
        }, timeoutMs);

        window[callbackName] = (payload) => {
            if (settled) return;
            settled = true;
            cleanup();
            resolve(payload);
        };
        script.onerror = () => {
            if (settled) return;
            settled = true;
            cleanup();
            reject(new Error('Referral service unavailable'));
        };

        script.src = `${GOOGLE_SCRIPT_URL}?${query.toString()}`;
        document.head.appendChild(script);
    });
}

function captureReferralToken() {
    const params = new URLSearchParams(window.location.search);
    const fromUrl = params.get('ref');
    if (isValidReferralToken(fromUrl)) {
        const token = fromUrl.toUpperCase();
        try { localStorage.setItem(REFERRAL_TOKEN_KEY, token); } catch {}
        return token;
    }
    try {
        const stored = localStorage.getItem(REFERRAL_TOKEN_KEY);
        return isValidReferralToken(stored) ? stored.toUpperCase() : null;
    } catch {
        return null;
    }
}

function showReferralBanner(token) {
    if (document.getElementById('referral-banner')) return;
    const main = document.querySelector('main');
    if (!main) return;

    const banner = document.createElement('div');
    banner.id = 'referral-banner';
    banner.className = 'referral-banner';
    const code = document.createElement('strong');
    code.textContent = token;
    banner.append('You came via referral code ', code, '. Mention it when you message me.');
    main.prepend(banner);
}

function decorateReferralLinks(token) {
    document.querySelectorAll('a[href]').forEach((link) => {
        const href = link.getAttribute('href') || '';

        if (href.startsWith('mailto:')) {
            if (href.toLowerCase().includes('body=')) return;
            const body = `Hi Arjun,\n\nI was referred by ${token}. I'd like to discuss a project.`;
            const separator = href.includes('?') ? '&' : '?';
            link.setAttribute('href', `${href}${separator}body=${encodeURIComponent(body)}`);
            return;
        }

        if (!href.includes('calendly.com')) return;
        try {
            const url = new URL(link.href, window.location.origin);
            if (!url.searchParams.has('a1')) {
                url.searchParams.set('a1', token);
                link.setAttribute('href', url.toString());
            }
        } catch {}
    });
}

function tierForPaidCount(count) {
    if (count >= 5) return 50;
    if (count >= 3) return 45;
    return 40;
}

function updateReferralProgress(paidCount) {
    const progress = document.getElementById('referral-progress');
    if (!progress) return;

    const count = Math.max(0, Number(paidCount) || 0);
    const tier = tierForPaidCount(count);
    progress.hidden = false;

    const label = document.getElementById('referral-tier-label');
    if (label) label.textContent = `${tier}% rate`;
    const countEl = document.getElementById('referral-progress-count');
    if (countEl) countEl.textContent = `${count} paid ${count === 1 ? 'project' : 'projects'}`;

    document.querySelectorAll('.referral-tier-chips [data-tier]').forEach((chip) => {
        chip.classList.toggle('active', Number(chip.dataset.tier) === tier);
    });

    const next = document.getElementById('referral-next-tier');
    if (next) {
        if (tier === 50) {
            next.textContent = 'Top tier unlocked.';
        } else {
            const target = tier === 40 ? 3 : 5;
            const remaining = target - count;
            next.textContent = `${remaining} more paid ${remaining === 1 ? 'project' : 'projects'} to unlock ${tier === 40 ? 45 : 50}%.`;
        }
    }
}

function updateReferralResult(token, basePath, paidCount) {
    const result = document.getElementById('referral-result');
    if (!result) return;

    result.hidden = false;
    const codeOut = document.getElementById('referral-code-output');
    if (codeOut) codeOut.textContent = token;
    const linkOut = document.getElementById('referral-link-output');
    if (linkOut) linkOut.value = `${window.location.origin}${basePath}/?ref=${token}`;
    updateReferralProgress(paidCount);
}

function setReferralStatus(id, message, isError = false) {
    const status = document.getElementById(id);
    if (!status) return;
    status.textContent = message;
    status.classList.toggle('error', isError);
}

function bindReferralForms() {
    const issueForm = document.getElementById('referral-issue-form');
    if (issueForm) {
        issueForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = issueForm.querySelector('input[type="email"]')?.value.trim();
            const btn = issueForm.querySelector('button');
            if (!email) return;

            setReferralStatus('referral-issue-status', 'Getting your link...');
            if (btn) btn.disabled = true;

            try {
                const payload = await jsonpCall('register', {
                    email,
                    token: generateReferralToken()
                });
                if (!payload?.ok || !isValidReferralToken(payload.token)) {
                    throw new Error('Referral register failed');
                }
                updateReferralResult(payload.token, issueForm.dataset.basePath || '', payload.paidEngagements || 0);
                setReferralStatus('referral-issue-status', '');
                trackEvent('referral_link_generated', { page_path: window.location.pathname });
            } catch {
                setReferralStatus('referral-issue-status', 'Could not create your link. Try again.', true);
            } finally {
                if (btn) btn.disabled = false;
            }
        });
    }

    const recoverForm = document.getElementById('referral-recover-form');
    if (recoverForm) {
        recoverForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = recoverForm.querySelector('input[type="email"]')?.value.trim();
            const btn = recoverForm.querySelector('button');
            if (!email) return;

            setReferralStatus('referral-recover-status', 'Looking up your link...');
            if (btn) btn.disabled = true;

            try {
                const payload = await jsonpCall('lookup', { email });
                if (!payload?.ok || !isValidReferralToken(payload.token)) {
                    setReferralStatus('referral-recover-status', 'No link yet. Use the form above to get one.', true);
                    return;
                }
                updateReferralResult(payload.token, recoverForm.dataset.basePath || '', payload.paidEngagements || 0);
                setReferralStatus('referral-recover-status', '');
                trackEvent('referral_link_recovered', { page_path: window.location.pathname });
            } catch {
                setReferralStatus('referral-recover-status', 'Could not find your link. Try again.', true);
            } finally {
                if (btn) btn.disabled = false;
            }
        });
    }

    const copyBtn = document.getElementById('referral-copy');
    if (copyBtn) {
        copyBtn.addEventListener('click', async () => {
            const linkOut = document.getElementById('referral-link-output');
            if (!linkOut?.value) return;
            try {
                await navigator.clipboard.writeText(linkOut.value);
                copyBtn.textContent = 'Copied';
                setTimeout(() => { copyBtn.textContent = 'Copy'; }, 1500);
                trackEvent('referral_link_copied', { page_path: window.location.pathname });
            } catch {
                linkOut.select();
                document.execCommand('copy');
                copyBtn.textContent = 'Copied';
                setTimeout(() => { copyBtn.textContent = 'Copy'; }, 1500);
            }
        });
    }
}

function handleLinkClick(link) {
    const rawHref = link.getAttribute('href') || '';
    if (!rawHref || rawHref.startsWith('#')) return;

    const sourcePage = window.location.pathname;
    const linkText = link.textContent.replace(/\s+/g, ' ').trim();

    if (rawHref.includes('dub.sh/arjun-ms-resume') || rawHref === '/resume') {
        trackEvent('resume_clicked', { source_page: sourcePage });
        return;
    }

    if (rawHref.includes('calendly.com')) {
        trackEvent('booking_clicked', { source_page: sourcePage });
        return;
    }

    if (rawHref.includes('wa.me')) {
        trackEvent('whatsapp_click', { source_page: sourcePage });
        return;
    }

    if (rawHref.startsWith('mailto:')) {
        trackEvent('outbound_clicked', {
            category: 'email',
            label: link.getAttribute('title') || 'Email',
            source_page: sourcePage
        });
        return;
    }

    let parsedUrl;
    try {
        parsedUrl = new URL(link.href, window.location.origin);
    } catch {
        return;
    }

    if (parsedUrl.origin === window.location.origin) return;

    const projectCard = link.closest('.project-card');
    if (projectCard) {
        const projectTitle = projectCard.querySelector('.project-title')?.textContent?.trim() || 'Project';
        trackEvent('outbound_clicked', {
            category: 'project',
            label: `${projectTitle} - ${linkText || parsedUrl.hostname}`,
            source_page: sourcePage
        });
        return;
    }

    if (link.closest('.blog-card, .archive-links')) {
        trackEvent('outbound_clicked', {
            category: 'article',
            label: linkText || parsedUrl.hostname,
            source_page: sourcePage
        });
        return;
    }

    const hostname = parsedUrl.hostname.replace(/^www\./, '');
    const isSocial = SOCIAL_HOSTS.some((host) => hostname === host || hostname.endsWith(`.${host}`));

    trackEvent('outbound_clicked', {
        category: isSocial ? 'social' : 'external',
        label: link.getAttribute('title') || linkText || hostname,
        source_page: sourcePage
    });
}

document.addEventListener('DOMContentLoaded', () => {
    document.addEventListener('click', (e) => {
        const link = e.target instanceof Element ? e.target.closest('a') : null;
        if (link) handleLinkClick(link);
    });

    const whatsappBubble = document.getElementById('whatsapp-bubble');
    if (whatsappBubble) {
        const whatsappBubbleObserver = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        whatsappBubble.classList.add('visible');
                        whatsappBubbleObserver.disconnect();
                    }
                });
            },
            { rootMargin: '0px 0px 400px 0px' }
        );
        whatsappBubbleObserver.observe(whatsappBubble);
    }

    document.addEventListener('copy', () => {
        const selection = window.getSelection();
        const selectionElement = selection?.anchorNode?.parentElement;
        if (selectionElement?.closest('pre')) {
            trackEvent('code_sample_copied', {
                source_page: window.location.pathname
            });
        }
    });

    const searchInput = document.getElementById('search-input');
    if (searchInput) {
        let searchTimer;
        searchInput.addEventListener('keyup', (e) => {
            clearTimeout(searchTimer);
            const queryLength = e.target.value.trim().length;
            if (!queryLength) return;

            searchTimer = setTimeout(() => {
                const visibleCards = Array.from(document.querySelectorAll('.blog-card'))
                    .filter((card) => card.style.display !== 'none');
                trackEvent('blog_searched', {
                    query_length: queryLength,
                    results_count: visibleCards.length
                });
            }, 600);
        });
    }

    const referralToken = captureReferralToken();
    if (referralToken) {
        showReferralBanner(referralToken);
        decorateReferralLinks(referralToken);
        trackEvent('referral_link_opened', { page_path: window.location.pathname });
        jsonpCall('visit', { token: referralToken }).catch(() => {});
    }
    bindReferralForms();

    const form = document.querySelector('form.subscribe-form:not(.referral-form)');

    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();

            const emailInput = form.querySelector('input[type="email"]');
            const email = emailInput.value.trim();
            const btn = form.querySelector('button');
            const originalBtnText = btn.innerHTML;

            btn.innerHTML = 'Subscribing...';
            btn.disabled = true;
            logPostHog('info', 'newsletter_delivery_started', {
                source_page: window.location.pathname
            });

            try {
                // 1. Google Sheets request (with keepalive to survive immediate tab close)
                const googleUrl = `${GOOGLE_SCRIPT_URL}?email=${encodeURIComponent(email)}`;
                const googlePromise = fetch(googleUrl, {
                    method: 'GET',
                    mode: 'no-cors',
                    keepalive: true
                }).catch(err => {
                    console.error('Google Sheet Error:', err);
                });

                // 2. Audienceful request (direct from browser to pass anti-bot checks)
                const formData = new FormData();
                formData.append('email', email);

                const audiencefulPromise = fetch(AUDIENCEFUL_URL, {
                    method: 'POST',
                    mode: 'no-cors',
                    keepalive: true,
                    body: formData
                }).catch(err => {
                    console.error('Audienceful Error:', err);
                });

                // Await both dispatches
                await Promise.all([googlePromise, audiencefulPromise]);

                trackEvent('newsletter_subscribed', {
                    page_path: window.location.pathname
                });
                logPostHog('info', 'newsletter_delivery_completed', {
                    source_page: window.location.pathname
                });

                // Update UI to success state
                form.style.display = 'none';
                const successMsg = document.querySelector('.subscribe-success');
                if (successMsg) {
                    successMsg.style.display = 'block';
                } else {
                    const msg = document.createElement('div');
                    msg.innerHTML = '<i class="fa-solid fa-check"></i> Thanks for subscribing!';
                    msg.style.color = 'var(--accent-color)';
                    msg.style.marginTop = '1rem';
                    msg.style.fontWeight = '500';
                    form.parentNode.appendChild(msg);
                }
            } catch (error) {
                console.error('Subscription error:', error);
                logPostHog('error', 'newsletter_delivery_failed', {
                    source_page: window.location.pathname
                });
                btn.innerHTML = originalBtnText;
                btn.disabled = false;
                alert('Something went wrong. Please try again.');
            }
        });
    }
});
