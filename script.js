// Mobile menu toggle
const mobileMenu = document.getElementById('mobile-menu');
const navLinks = document.querySelector('.nav-links');

const closeMobileMenu = () => {
    if (navLinks) navLinks.classList.remove('active');
    if (mobileMenu) mobileMenu.classList.remove('active');
};

if (mobileMenu && navLinks) {
    mobileMenu.addEventListener('click', () => {
        navLinks.classList.toggle('active');
        mobileMenu.classList.toggle('active');
    });

    document.querySelectorAll('.nav-links a').forEach(link => {
        link.addEventListener('click', closeMobileMenu);
    });
}

// Navbar scroll effect
window.addEventListener('scroll', () => {
    const navbar = document.querySelector('.navbar');
    if (navbar) navbar.classList.toggle('scrolled', window.scrollY > 50);
});

// Modals (About + Contact): open, close on ×, backdrop click or Escape
const aboutModal = document.getElementById('about-modal');
const contactModal = document.getElementById('contact-modal');

// The contact card lives in the bottom section; the contact modal borrows
// that same card while open (one form, identical in both places). A
// placeholder keeps the section's height so the page doesn't jump.
const contactCard = document.getElementById('contact-card');
const contactCardHome = document.createElement('div');

const borrowContactCard = () => {
    contactCardHome.style.height = `${contactCard.offsetHeight}px`;
    contactCard.before(contactCardHome);
    contactModal.querySelector('.modal-card').appendChild(contactCard);
};

const returnContactCard = () => {
    if (!contactCardHome.isConnected) return;
    contactCardHome.replaceWith(contactCard);
};

const closeModal = (modal) => {
    modal.classList.remove('active');
    if (modal === contactModal) returnContactCard();
    if (!document.querySelector('.modal-overlay.active')) document.body.classList.remove('no-scroll');
};

const openModal = (modal) => {
    document.querySelectorAll('.modal-overlay.active').forEach(closeModal);
    closeMobileMenu();
    if (modal === contactModal) borrowContactCard();
    modal.classList.add('active');
    document.body.classList.add('no-scroll');
};

document.getElementById('about-nav-btn')?.addEventListener('click', (e) => {
    e.preventDefault();
    openModal(aboutModal);
});

document.querySelectorAll('.contact-open').forEach(btn => {
    btn.addEventListener('click', (e) => {
        e.preventDefault();
        openModal(contactModal);
    });
});

document.querySelectorAll('.modal-overlay').forEach(modal => {
    modal.addEventListener('click', (e) => {
        if (e.target === modal || e.target.closest('.modal-close')) closeModal(modal);
    });
});

document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    document.querySelectorAll('.modal-overlay.active').forEach(closeModal);
    closeLightbox();
});

// Seamless marquees: clone the original set until the track is at least
// one set wider than the screen, then slide by exactly one set's width.
// Items use margin (not gap) so every set has the same width and the
// loop point lands pixel-perfect — no visible jump.
function setupMarquee(track) {
    if (!track.dataset.set) {
        track.dataset.set = track.children.length;
    }
    const setSize = Number(track.dataset.set);
    while (track.children.length > setSize) track.lastElementChild.remove();

    const originals = [...track.children];
    const setWidth = track.scrollWidth;
    if (!setWidth) return;

    const copies = Math.ceil(track.parentElement.clientWidth / setWidth) + 1;
    for (let i = 0; i < copies; i++) {
        originals.forEach(el => {
            const clone = el.cloneNode(true);
            clone.setAttribute('aria-hidden', 'true');
            track.appendChild(clone);
        });
    }
    track.style.setProperty('--marquee-shift', `-${setWidth}px`);
    // Constant speed regardless of how wide the set is
    const speed = Number(track.parentElement.dataset.speed || 60);
    track.style.setProperty('--marquee-duration', `${setWidth / speed}s`);
    track.classList.add('ready');
}

const marqueeTracks = document.querySelectorAll('.marquee-track');
window.addEventListener('load', () => marqueeTracks.forEach(setupMarquee));
let marqueeResizeTimer;
window.addEventListener('resize', () => {
    clearTimeout(marqueeResizeTimer);
    marqueeResizeTimer = setTimeout(() => marqueeTracks.forEach(setupMarquee), 200);
});

// Dynamic current year in footer
const yearEl = document.getElementById('current-year');
if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
}

// Lightbox: shows any artwork at full size; arrows, keyboard and swipes
// move through every artwork on the page in order.
const lightbox = document.getElementById('lightbox');
const lightboxImg = document.getElementById('lightbox-img');
const lightboxCount = document.getElementById('lightbox-count');
const artworks = [...document.querySelectorAll('.section-banner[data-full], .art[data-full]')];
let lightboxIndex = 0;

const showArtwork = (i) => {
    lightboxIndex = (i + artworks.length) % artworks.length;
    const art = artworks[lightboxIndex];
    lightboxImg.src = art.dataset.full;
    lightboxImg.alt = art.querySelector('img')?.alt || '';
    lightboxCount.textContent = `${lightboxIndex + 1} / ${artworks.length}`;
    // Warm up the neighbours so the arrows feel instant
    [1, -1].forEach(d => { new Image().src = artworks[(lightboxIndex + d + artworks.length) % artworks.length].dataset.full; });
};

window.openLightbox = function(src) {
    if (!lightbox) return;
    const i = artworks.findIndex(a => a.dataset.full === src);
    showArtwork(i < 0 ? 0 : i);
    lightbox.classList.add('active');
    document.body.classList.add('no-scroll');
};

window.closeLightbox = function() {
    if (!lightbox || !lightbox.classList.contains('active')) return;
    lightbox.classList.remove('active');
    if (!document.querySelector('.modal-overlay.active')) document.body.classList.remove('no-scroll');
};

artworks.forEach((art, i) => {
    art.addEventListener('click', () => {
        showArtwork(i);
        lightbox.classList.add('active');
        document.body.classList.add('no-scroll');
    });
});

if (lightbox) {
    lightbox.addEventListener('click', (e) => {
        if (e.target.closest('.lightbox-prev')) showArtwork(lightboxIndex - 1);
        else if (e.target.closest('.lightbox-next')) showArtwork(lightboxIndex + 1);
        else if (e.target !== lightboxImg) closeLightbox();
    });
    document.addEventListener('keydown', (e) => {
        if (!lightbox.classList.contains('active')) return;
        if (e.key === 'ArrowLeft') showArtwork(lightboxIndex - 1);
        if (e.key === 'ArrowRight') showArtwork(lightboxIndex + 1);
    });
    // Swipe left/right on phones
    let startX = null;
    lightbox.addEventListener('touchstart', (e) => { startX = e.touches[0].clientX; }, { passive: true });
    lightbox.addEventListener('touchend', (e) => {
        if (startX === null) return;
        const dx = e.changedTouches[0].clientX - startX;
        if (Math.abs(dx) > 50) showArtwork(lightboxIndex + (dx < 0 ? 1 : -1));
        startX = null;
    }, { passive: true });
}

// Sketch reveal with a brush: on artworks with data-reveal, moving the mouse
// (or dragging a finger) paints the sketch over the illustration. Every dab
// of paint fades on its own clock, so a stroke disappears progressively in
// the order it was painted and is fully gone BRUSH_LIFE_MS after each part
// was laid down. The first time each image scrolls into view, a quick
// brushstroke across the middle invites people to try it.
const BRUSH_LIFE_MS = 2000;   // each dab is fully gone this long after painting
const BRUSH_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 3.5l6 6-8.2 8.2-6-6z M6.3 11.7l6 6c-.8 2.6-3.2 3.8-6.3 3.8H3l.5-1c1.3-2.6.7-5.4 2.8-8.8z" fill="currentColor"/></svg>';
const isTouchDevice = window.matchMedia('(hover: none)').matches;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// A few pre-rendered brush stamps (soft core + loose bristles), reused for
// every dab so redrawing hundreds of dabs per frame stays cheap.
const brushStamps = Array.from({ length: 4 }, () => {
    const S = 128, r = S / 2;
    const c = document.createElement('canvas');
    c.width = c.height = S;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(r, r, 0, r, r, r * 0.8);
    grad.addColorStop(0, 'rgba(0,0,0,0.9)');
    grad.addColorStop(0.6, 'rgba(0,0,0,0.6)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad;
    g.beginPath();
    g.arc(r, r, r * 0.8, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = 'rgba(0,0,0,0.35)';
    for (let i = 0; i < 9; i++) {
        const a = Math.random() * Math.PI * 2;
        const d = r * (0.35 + Math.random() * 0.45);
        g.beginPath();
        g.arc(r + Math.cos(a) * d, r + Math.sin(a) * d, r * (0.06 + Math.random() * 0.12), 0, Math.PI * 2);
        g.fill();
    }
    return c;
});

function setupBrushReveal(item, sketch) {
    const canvas = document.createElement('canvas');
    canvas.className = 'reveal-canvas';
    const ctx = canvas.getContext('2d');
    const mask = document.createElement('canvas');
    const mctx = mask.getContext('2d');

    const hint = document.createElement('span');
    hint.className = 'reveal-hint';
    hint.innerHTML = BRUSH_SVG + `<span>${isTouchDevice ? 'Paint with your finger to see the sketch' : 'Paint with the cursor to see the sketch'}</span>`;

    item.append(canvas, hint);
    item.classList.add('reveal-item');

    let w = 0, h = 0;
    let last = null;
    let dabs = [];          // { x, y, size, born, stamp }
    let running = false;
    let userTouched = false;

    const resize = () => {
        const r = item.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        w = r.width;
        h = r.height;
        [canvas, mask].forEach(c => {
            c.width = Math.max(1, Math.round(w * dpr));
            c.height = Math.max(1, Math.round(h * dpr));
        });
        mctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        dabs = [];
    };
    resize();
    new ResizeObserver(resize).observe(item);

    const brushSize = () => Math.max(26, Math.min(w, h) * (isTouchDevice ? 0.1 : 0.075));

    const render = () => {
        const now = performance.now();
        dabs = dabs.filter(d => now - d.born < BRUSH_LIFE_MS);

        mctx.clearRect(0, 0, w, h);
        for (const d of dabs) {
            const t = (now - d.born) / BRUSH_LIFE_MS;
            // Stays strong at first, then fades out smoothly to zero
            mctx.globalAlpha = 1 - t * t;
            mctx.drawImage(d.stamp, d.x - d.size, d.y - d.size, d.size * 2, d.size * 2);
        }
        mctx.globalAlpha = 1;

        ctx.globalCompositeOperation = 'source-over';
        ctx.clearRect(0, 0, w, h);
        if (dabs.length) {
            ctx.drawImage(sketch, 0, 0, w, h);
            ctx.globalCompositeOperation = 'destination-in';
            ctx.drawImage(mask, 0, 0, w, h);
            ctx.globalCompositeOperation = 'source-over';
            requestAnimationFrame(render);
        } else {
            running = false;
        }
    };

    const start = () => {
        if (running) return;
        running = true;
        requestAnimationFrame(render);
    };

    const addDab = (x, y, size, born) => {
        dabs.push({ x, y, size, born, stamp: brushStamps[(Math.random() * brushStamps.length) | 0] });
    };

    const paintTo = (x, y) => {
        const size = brushSize();
        const now = performance.now();
        if (last) {
            const dx = x - last.x, dy = y - last.y;
            const dist = Math.hypot(dx, dy);
            const step = size * 0.3;
            for (let t = step; t < dist; t += step) addDab(last.x + dx * t / dist, last.y + dy * t / dist, size, now);
        }
        addDab(x, y, size, now);
        last = { x, y };
        start();
    };

    const local = (cx, cy) => {
        const r = item.getBoundingClientRect();
        return [cx - r.left, cy - r.top];
    };

    const firstTouch = () => {
        if (userTouched) return;
        userTouched = true;
        item.classList.add('reveal-used');
    };

    // Mouse: just moving over the image paints
    item.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse') return;
        firstTouch();
        paintTo(...local(e.clientX, e.clientY));
    });
    item.addEventListener('pointerleave', (e) => {
        if (e.pointerType === 'mouse') last = null;
    });

    // Finger: dragging paints and does not scroll the page
    item.addEventListener('touchstart', (e) => {
        firstTouch();
        last = null;
        const t = e.touches[0];
        paintTo(...local(t.clientX, t.clientY));
    }, { passive: true });
    item.addEventListener('touchmove', (e) => {
        e.preventDefault();
        const t = e.touches[0];
        paintTo(...local(t.clientX, t.clientY));
    }, { passive: false });
    item.addEventListener('touchend', () => { last = null; }, { passive: true });

    // Intro: a quick, hand-made-looking zigzag brushstroke running diagonally
    // from the top left to the bottom right. It has INTRO_ZIGZAGS zigzags
    // (two swings each); swings are widest in the middle and narrow toward
    // the ends, and every swing gets a slightly random size and spacing,
    // plus a small wobble, so it never looks mechanical.
    const INTRO_ZIGZAGS = 5;
    let introPath = null;

    const makeIntroPath = () => {
        const swings = INTRO_ZIGZAGS * 2;
        const rand = (a, b) => a + Math.random() * (b - a);
        const pts = [{ p: 0, o: 0 }];
        for (let i = 1; i < swings; i++) {
            const p = i / swings + rand(-0.025, 0.025);
            const envelope = 0.3 + 0.7 * Math.sin(Math.PI * p);   // big in the centre
            pts.push({ p, o: (i % 2 ? 1 : -1) * envelope * rand(0.7, 1.25) });
        }
        pts.push({ p: 1, o: 0 });
        return { pts, phases: [rand(0, 6.3), rand(0, 6.3), rand(0, 6.3)] };
    };

    const introPoint = (p) => {
        const x0 = w * 0.24, y0 = h * 0.24, x1 = w * 0.76, y1 = h * 0.76;
        const dx = x1 - x0, dy = y1 - y0;
        const len = Math.hypot(dx, dy);
        const nx = -dy / len, ny = dx / len;            // perpendicular to the diagonal
        const { pts, phases } = introPath;
        let k = 1;
        while (k < pts.length - 1 && pts[k].p < p) k++;
        const a = pts[k - 1], b = pts[k];
        const u = Math.min(1, Math.max(0, (p - a.p) / (b.p - a.p || 1)));
        // Mostly straight swings with slightly rounded turns, like a real stroke
        const s = 0.6 * u + 0.4 * (u * u * (3 - 2 * u));
        const base = Math.min(w, h) * 0.3;
        const wobble = Math.min(w, h) * 0.012 * (Math.sin(p * 23 + phases[0]) + 0.6 * Math.sin(p * 41 + phases[1]));
        const off = base * (a.o + (b.o - a.o) * s) + wobble;
        const along = p + 0.01 * Math.sin(p * 17 + phases[2]);
        return [x0 + dx * along + nx * off, y0 + dy * along + ny * off];
    };

    const playIntro = () => {
        if (userTouched) return;
        introPath = makeIntroPath();
        const duration = 1100;
        const t0 = performance.now();
        let drawnTo = 0;
        last = null;
        const stepIntro = (now) => {
            if (userTouched) return;
            const p = Math.min(1, (now - t0) / duration);
            // Walk the path in small steps so the zigzag corners stay sharp
            // even if a frame is skipped
            for (let q = drawnTo; q < p; q += 0.004) paintTo(...introPoint(q));
            paintTo(...introPoint(p));
            drawnTo = p;
            if (p < 1) requestAnimationFrame(stepIntro);
            else last = null;
        };
        requestAnimationFrame(stepIntro);
    };

    if (!reduceMotion) {
        const io = new IntersectionObserver((entries) => {
            if (entries.some(en => en.isIntersecting)) {
                io.disconnect();
                setTimeout(playIntro, 300);
            }
        }, { threshold: 0.5 });
        io.observe(item);
    }
}

document.querySelectorAll('.art[data-reveal]').forEach(item => {
    const sketch = new Image();
    sketch.decoding = 'async';
    // Only enable once the sketch exists, so a missing file changes nothing
    sketch.onload = () => setupBrushReveal(item, sketch);
    sketch.src = item.dataset.reveal;
});

// Character sketches carousel: hovering (mouse) or tapping (finger) a
// construction sketch shows the finished drawing of that character for
// 1.2 seconds. Delegated on the container, so it also works on the clones
// the marquee adds.
const DRAWN_SHOW_MS = 1200;
document.querySelectorAll('.sketch-marquee').forEach(marquee => {
    const reveal = (item) => {
        if (!item) return;
        let drawn = item.querySelector('.sketch-drawn');
        if (!drawn) {
            drawn = new Image();
            drawn.className = 'sketch-drawn';
            drawn.alt = '';
            drawn.src = item.dataset.drawn;
            item.appendChild(drawn);
        }
        item.classList.add('show-drawn');
        clearTimeout(item._drawnTimer);
        item._drawnTimer = setTimeout(() => item.classList.remove('show-drawn'), DRAWN_SHOW_MS);
    };
    marquee.addEventListener('pointerover', (e) => {
        if (e.pointerType !== 'mouse') return;
        const item = e.target.closest('.sketch-item');
        if (item && !item.contains(e.relatedTarget)) reveal(item);
    });
    marquee.addEventListener('click', (e) => reveal(e.target.closest('.sketch-item')));
    // Preload the drawings so they appear instantly
    marquee.querySelectorAll('.sketch-item[data-drawn]').forEach(it => { new Image().src = it.dataset.drawn; });
});

// Gingerbread house on phones: when it first shows up it looks like a card
// with the interior and sketch beside it. As it travels to the middle of the
// screen the house grows to the full screen width, and the interior and
// sketch grow with it, as if the whole collage were zoomed: the part of them
// that sat over the house stays on screen as a tab at the right edge, the
// rest goes off screen. The first tap on a tab slides both out whole, the
// second opens the tapped one in the lightbox. Large screens keep the static
// card. Only transforms are animated, so nothing below the house moves.
const houseMobile = window.matchMedia('(max-width: 768px)');

function setupHouseScroll(house) {
    const main = house.querySelector('.house-main');
    const cutouts = [...house.querySelectorAll('.house-cutout')];
    if (!main) return;
    let queued = false;
    let progress = 0;
    let open = false;
    const smooth = (t) => t * t * (3 - 2 * t);

    const reset = () => {
        [main, ...cutouts].forEach(el => { el.style.transform = el.style.borderRadius = el.style.boxShadow = ''; });
        cutouts.forEach(c => c.classList.remove('is-open', 'is-sliding'));
        house.classList.remove('is-scrolling');
        open = false;
        progress = 0;
    };

    const update = () => {
        queued = false;
        if (!houseMobile.matches) return;
        const vh = window.innerHeight;
        const vw = document.documentElement.clientWidth;
        const r = house.getBoundingClientRect();
        const center = r.top + r.height / 2;
        // 0 while the middle of the house is at the bottom of the screen (it
        // is just appearing), 1 once it reaches the middle of the screen
        const raw = (vh - center) / (vh / 2);
        const p = smooth(Math.min(1, Math.max(0, raw)));
        progress = p;

        // Untransformed geometry of the main image (page x, house-relative y)
        const left = house.offsetLeft + main.offsetLeft;
        const width = main.offsetWidth;
        const mcx = left + width / 2;
        const mcy = main.offsetTop + main.offsetHeight / 2;
        const scale = 1 + (vw / width - 1) * p;
        const dx = (vw / 2 - mcx) * p;
        main.style.transform = p ? `translateX(${dx}px) scale(${scale})` : '';
        main.style.borderRadius = `${(10 * (1 - p)) / scale}px`;
        main.style.boxShadow = p ? `0 10px 30px rgba(0, 0, 0, ${0.35 * (1 - p)})` : '';

        cutouts.forEach(c => {
            const cw = c.offsetWidth;
            const ccx = house.offsetLeft + c.offsetLeft + cw / 2;
            const ccy = c.offsetTop + c.offsetHeight / 2;
            // Same zoom as the house, around the house's center
            let tx = dx + (ccx - mcx) * (scale - 1);
            const ty = (ccy - mcy) * (scale - 1);
            if (open) {
                // Slide left until the whole cutout fits inside the screen
                tx = Math.min(tx, vw * 0.98 - cw * scale / 2 - ccx);
            }
            c.style.transform = (tx || ty || p) ? `translate(${tx}px, ${ty}px) scale(${scale})` : '';
        });
        house.classList.toggle('is-scrolling', p > 0 && p < 1);
    };

    const queue = () => {
        if (queued) return;
        queued = true;
        requestAnimationFrame(update);
    };

    const setOpen = (value) => {
        if (open === value) return;
        open = value;
        cutouts.forEach(c => {
            c.classList.add('is-sliding');
            c.classList.toggle('is-open', value);
            clearTimeout(c._slideTimer);
            c._slideTimer = setTimeout(() => c.classList.remove('is-sliding'), 520);
        });
        update();
    };

    // First tap on a tab: slide both out (like hovering). Second tap: the
    // artwork's own click handler opens the lightbox. Capture runs first.
    house.addEventListener('click', (e) => {
        if (!houseMobile.matches) return;
        const c = e.target.closest('.house-cutout');
        if (c && progress > 0.5 && !open) {
            e.stopPropagation();
            setOpen(true);
        }
    }, true);
    // Tapping anywhere else tucks them back in
    document.addEventListener('click', (e) => {
        if (open && !cutouts.some(c => c.contains(e.target))) setOpen(false);
    });

    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    houseMobile.addEventListener('change', () => { reset(); queue(); });
    update();
}

// The interior and sketch hop each time the house arrives at the middle of
// the screen (on every screen size)
function setupHouseHop(house) {
    let centered = false;
    let queued = false;
    const check = () => {
        queued = false;
        const r = house.getBoundingClientRect();
        const offset = Math.abs(r.top + r.height / 2 - window.innerHeight / 2);
        const now = offset < window.innerHeight * 0.15;
        if (now && !centered) {
            house.classList.remove('is-hopping');
            void house.offsetWidth;   // restart the animation
            house.classList.add('is-hopping');
        }
        // Leave a margin before it can hop again, so small scrolls don't retrigger
        if (offset > window.innerHeight * 0.3) centered = false;
        else if (now) centered = true;
    };
    house.addEventListener('animationend', (e) => {
        if (e.target.closest('.house-sketch')) house.classList.remove('is-hopping');
    });
    window.addEventListener('scroll', () => {
        if (queued) return;
        queued = true;
        requestAnimationFrame(check);
    }, { passive: true });
}

if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.querySelectorAll('.house').forEach(h => { setupHouseScroll(h); setupHouseHop(h); });
}

// Provisional contact email. It never appears as text in the HTML: it is
// assembled here only when someone uses it, which keeps simple address
// scrapers from picking it up.
const contactAddress = () => [['xd', 'randiu'].reverse().join(''), ['com', 'gmail'].reverse().join('.')].join(String.fromCharCode(64));

const contactForm = document.getElementById('contact-form');
const formMsg = document.getElementById('form-msg');

const showFormMsg = (text, type) => {
    formMsg.textContent = text;
    formMsg.className = `form-msg ${type}`;
};

// Many computers have no email app set up, so a bare mailto: link can do
// nothing at all. Offer Gmail in the browser, the email app, and copying.
const showMailOptions = (subject = '', body = '') => {
    const to = contactAddress();
    const q = (s, b) => `subject=${encodeURIComponent(s)}&body=${encodeURIComponent(b)}`;
    const gmail = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(to)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    const outlook = `https://outlook.live.com/mail/0/deeplink/compose?to=${encodeURIComponent(to)}&${q(subject, body)}`;
    formMsg.className = 'form-msg success mail-options';
    formMsg.innerHTML = '';
    const intro = document.createElement('p');
    intro.textContent = subject
        ? 'Choose how to send your message:'
        : 'Choose how to write to me:';
    const row = document.createElement('div');
    row.className = 'mail-options__row';
    const link = (label, href, newTab) => {
        const a = document.createElement('a');
        a.className = 'btn btn--small';
        a.textContent = label;
        a.href = href;
        if (newTab) { a.target = '_blank'; a.rel = 'noopener'; }
        return a;
    };
    const copy = document.createElement('button');
    copy.type = 'button';
    copy.className = 'btn btn--small btn--ghost';
    copy.textContent = 'Copy email address';
    copy.addEventListener('click', async () => {
        try {
            await navigator.clipboard.writeText(to);
            copy.textContent = 'Copied!';
        } catch {
            copy.textContent = to;
        }
    });
    row.append(
        link('Gmail', gmail, true),
        link('Outlook', outlook, true),
        link('Email app', `mailto:${to}?${q(subject, body)}`, false),
        copy,
    );
    formMsg.append(intro, row);
};

document.querySelectorAll('[data-mail]').forEach(link => {
    link.addEventListener('click', (e) => {
        e.preventDefault();
        showMailOptions();
        formMsg.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
});

// Contact form: posts to the Formspree endpoint in data-endpoint when it is
// set. Until then it offers ways to send the filled-in message by email.
if (contactForm && formMsg) {
    contactForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const endpoint = contactForm.dataset.endpoint;
        const f = contactForm.elements;
        const name = f.name.value.trim();

        if (!endpoint) {
            showMailOptions(
                `Portfolio contact from ${name}`,
                `${f.message.value.trim()}

${name} (${f.email.value.trim()})`,
            );
            return;
        }

        const submitBtn = contactForm.querySelector('button[type="submit"]');
        submitBtn.disabled = true;
        submitBtn.textContent = 'Sending…';
        try {
            const res = await fetch(endpoint, {
                method: 'POST',
                body: new FormData(contactForm),
                headers: { Accept: 'application/json' },
            });
            if (!res.ok) throw new Error(res.status);
            showFormMsg(`Thank you, ${name}! Your message has been sent.`, 'success');
            contactForm.reset();
        } catch {
            showFormMsg('Something went wrong sending your message. Please try again or reach me through Instagram.', 'error');
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Send Message';
        }
    });
}
