/* ─────────────────────────────────────────────────────────────────────────
   Shared appearance control — the colour circle

       <theme-ctl></theme-ctl>         a circle that opens a small menu
       <theme-ctl flat></theme-ctl>    the same controls laid out in place

   Colour schemes on top, Light/Dark underneath. The choices themselves live
   in palette.js; load that first, then this, both synchronously in <head>.
   --ctl-size sets the circle's diameter (36px unless a page says otherwise).
   ───────────────────────────────────────────────────────────────────────── */
(function () {
    var P = window.SitePalette;
    if (!P || !window.customElements) return;

    /* the dot for lucas' own colours, which live in each page's stylesheet. A page
       with its own accent says so: <theme-ctl og-light="…" og-dark="…"> */
    var OG = { light: '#6b2737', dark: '#c4707f' };
    var SCHEMES = [['og', 'OG', "lucas' colours"], ['vercel', 'Berzosa'], ['lse', 'LSE']];

    var css = document.createElement('style');
    css.textContent = [
        'theme-ctl{--ctl-line:color-mix(in srgb,var(--ink) 13%,transparent);--ctl-soft:color-mix(in srgb,var(--ink) 68%,var(--bg));--ctl-fill:color-mix(in srgb,var(--ink) 7%,transparent);position:relative;display:block;flex:none;line-height:1.2}',
        'theme-ctl button{margin:0;border:0;background:none;font-family:"DM Sans",sans-serif;font-weight:400;letter-spacing:.01em;text-transform:none;cursor:pointer;-webkit-tap-highlight-color:transparent}',
        'theme-ctl button:focus-visible{outline:2px solid var(--burgundy);outline-offset:2px}',
        'theme-ctl i{display:block;flex:none;width:16px;height:16px;border-radius:50%;background:var(--dot,var(--burgundy))}',
        /* the circle */
        'theme-ctl .ctl-btn{display:grid;place-items:center;width:var(--ctl-size,36px);height:var(--ctl-size,36px);padding:0;border:1px solid var(--ctl-line);border-radius:50%;background:var(--bg-glass,transparent);transition:border-color .3s,box-shadow .3s}',
        'theme-ctl .ctl-btn:hover,theme-ctl.open .ctl-btn{border-color:var(--burgundy);box-shadow:0 2px 12px var(--burgundy-glow,transparent)}',
        /* its menu */
        'theme-ctl .ctl-menu{position:absolute;right:0;top:calc(100% + 10px);z-index:5;width:212px;padding:6px;background:var(--bg);border:1px solid var(--ctl-line);border-radius:8px;box-shadow:0 18px 40px -16px rgba(0,0,0,.35);opacity:0;visibility:hidden;transform:translateY(-6px);transition:opacity .2s,transform .3s cubic-bezier(.16,1,.3,1),visibility 0s .3s}',
        'theme-ctl.open .ctl-menu{opacity:1;visibility:visible;transform:none;transition:opacity .2s,transform .3s cubic-bezier(.16,1,.3,1)}',
        'theme-ctl .ctl-schemes{display:grid;gap:2px}',
        'theme-ctl .ctl-schemes button{display:flex;align-items:center;gap:10px;width:100%;height:38px;padding:0 10px;border-radius:5px;font-size:.8rem;color:var(--ink);text-align:left;white-space:nowrap;transition:background .3s,color .3s}',
        'theme-ctl .ctl-schemes button:hover{background:var(--ctl-fill)}',
        'theme-ctl .ctl-schemes button[aria-pressed=true]{color:var(--burgundy);font-weight:500}',
        'theme-ctl .ctl-schemes button[aria-pressed=true] i{box-shadow:0 0 0 2px var(--bg),0 0 0 3px var(--burgundy)}',
        'theme-ctl small{margin-left:auto;font-size:.68rem;font-weight:400;color:var(--ctl-soft)}',
        'theme-ctl .ctl-mode{display:grid;grid-template-columns:1fr 1fr;gap:3px;margin-top:6px;padding:3px;border-radius:5px;background:var(--ctl-fill)}',
        'theme-ctl .ctl-mode button{height:30px;padding:0;border-radius:3px;font-size:.75rem;color:var(--ctl-soft);transition:background .3s,color .3s}',
        'theme-ctl .ctl-mode button:hover{color:var(--ink)}',
        'theme-ctl .ctl-mode button[aria-pressed=true]{background:var(--ink);color:var(--bg)}',
        /* laid flat: three equal chips, with the switch the same width below. Visibility is
           inherited, so the buttons can't be tapped while the panel holding them is closed */
        'theme-ctl[flat] .ctl-btn,theme-ctl[flat] small{display:none}',
        'theme-ctl[flat] .ctl-menu{position:static;width:auto;padding:0;border:0;background:none;box-shadow:none;opacity:1;visibility:inherit;transform:none;transition:none}',
        'theme-ctl[flat] .ctl-schemes{grid-template-columns:repeat(3,1fr);gap:8px}',
        'theme-ctl[flat] .ctl-schemes button{justify-content:center;gap:8px;height:42px;padding:0 6px;border:1px solid var(--ctl-line)}',
        'theme-ctl[flat] .ctl-schemes button[aria-pressed=true]{border-color:var(--burgundy)}',
        'theme-ctl[flat] .ctl-schemes button[aria-pressed=true] i{box-shadow:none}',
        'theme-ctl[flat] .ctl-mode{margin-top:8px}',
        'theme-ctl[flat] .ctl-mode button{height:36px;font-size:.8rem}',
        '@media print{theme-ctl{display:none}}'
    ].join('\n');
    document.head.appendChild(css);

    var count = 0;

    function sync(el) {
        var custom = P.custom(), m = P.mode(), sc = P.scheme();
        el.querySelectorAll('[data-mode]').forEach(function (b) {
            b.setAttribute('aria-pressed', !custom && b.dataset.mode === m);
        });
        el.querySelectorAll('[data-scheme]').forEach(function (b) {
            var k = b.dataset.scheme;
            b.setAttribute('aria-pressed', !custom && k === sc);
            b.style.setProperty('--dot', P.SCHEMES[k] ? P.SCHEMES[k][m].accent : (el.getAttribute('og-' + m) || OG[m]));
        });
    }

    class ThemeCtl extends HTMLElement {
        connectedCallback() {
            if (this.built) return;
            this.built = true;
            var el = this, id = 'ctlMenu' + (++count);
            el.innerHTML =
                '<button type="button" class="ctl-btn" aria-expanded="false" aria-controls="' + id + '" aria-label="Appearance"><i></i></button>' +
                '<div class="ctl-menu" id="' + id + '" role="group" aria-label="Appearance">' +
                    '<div class="ctl-schemes" role="group" aria-label="Colour scheme">' +
                        SCHEMES.map(function (s) {
                            return '<button type="button" data-scheme="' + s[0] + '"><i></i><span>' + s[1] + '</span>' + (s[2] ? '<small>' + s[2] + '</small>' : '') + '</button>';
                        }).join('') +
                    '</div>' +
                    '<div class="ctl-mode" role="group" aria-label="Light or dark">' +
                        '<button type="button" data-mode="light">Light</button><button type="button" data-mode="dark">Dark</button>' +
                    '</div>' +
                '</div>';
            var btn = el.querySelector('.ctl-btn');
            var open = function (yes) { el.classList.toggle('open', yes); btn.setAttribute('aria-expanded', yes); };

            el.addEventListener('click', function (e) {
                var b = e.target.closest('button');
                if (!b) return;
                if (b === btn) open(!el.classList.contains('open'));
                else if (b.dataset.mode) P.setMode(b.dataset.mode);
                else { P.setScheme(b.dataset.scheme); open(false); }
            });
            document.addEventListener('click', function (e) { if (!el.contains(e.target)) open(false); });
            document.addEventListener('keydown', function (e) {
                if (e.key === 'Escape' && el.classList.contains('open')) { open(false); btn.focus(); }
            });
            document.addEventListener('palettechange', function () { sync(el); });
            sync(el);
        }
    }
    customElements.define('theme-ctl', ThemeCtl);
}());
