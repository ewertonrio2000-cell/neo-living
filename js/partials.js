/* =========================================================
   NEO.LIVING — PARTIALS
   Inject header and footer markup so we have a single source.
   Pages just include this script and the markup is rendered.
   ========================================================= */

(() => {
    'use strict';

    // ---------- WhatsApp oficial (atendimento da Natacha) ----------
    const WA_NUMBER = '5521976309999';
    const WA_DEFAULT_MESSAGE = 'Olá, Neo Living. Quero conversar sobre um projeto.';

    // Origem do visitante: utm_source da URL (guardada na sessão) ou "direto"
    function waOrigin() {
        let src = '';
        try {
            src = new URLSearchParams(window.location.search).get('utm_source') || sessionStorage.getItem('nl_utm_source') || '';
            if (src) sessionStorage.setItem('nl_utm_source', src);
        } catch (e) {}
        return src || 'direto';
    }

    // Página atual em código curto: "home", "contact", "project-horizon-joa"…
    function waPageRef() {
        const page = window.location.pathname.replace(/\/$/, '').split('/').pop().replace('.html', '') || 'home';
        const id = new URLSearchParams(window.location.search).get('id');
        const ref = page === 'index' ? 'home' : page;
        return id ? ref + '-' + id : ref;
    }

    // Link wa.me com a mensagem e o "ref." de origem no fim, para o atendimento saber de onde veio o contato
    function waLink(message) {
        const text = (message || WA_DEFAULT_MESSAGE) + '\n\nref. ' + waPageRef() + ' · ' + waOrigin();
        return 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(text);
    }

    // Usado pelo formulário de contato (app.js)
    window.NL_WHATSAPP = { link: waLink };

    const HEADER_HTML = `
    <header class="site-header">
        <div class="site-header__inner">
            <a href="index.html" class="site-logo" aria-label="Neo Living — Home">
                <img class="site-logo__lockup site-logo__lockup--claro" src="assets/logos/lockup-mono-branco.svg" alt="Neo Living" width="140" height="31">
                <img class="site-logo__lockup site-logo__lockup--escuro" src="assets/logos/lockup-positivo.svg" alt="" width="140" height="31" aria-hidden="true">
                <img class="site-logo__simbolo site-logo__simbolo--claro" src="assets/logos/simbolo-mono-branco.svg" alt="" width="32" height="32" aria-hidden="true">
                <img class="site-logo__simbolo site-logo__simbolo--escuro" src="assets/logos/simbolo-positivo.svg" alt="" width="32" height="32" aria-hidden="true">
            </a>

            <nav class="site-nav" aria-label="Navegação principal">
                <ul class="site-nav__list">
                    <li><a href="index.html" class="site-nav__link site-nav__link--2l"><span class="site-nav__l1">Welcome to</span><span class="site-nav__l2">Neo.Living</span></a></li>
                    <li><a href="work-profile.html" class="site-nav__link site-nav__link--2l"><span class="site-nav__l1">Projetos</span><span class="site-nav__l2">Work Profile</span></a></li>
                    <li><a href="incorporacoes.html" class="site-nav__link site-nav__link--2l"><span class="site-nav__l1">Incorporações</span><span class="site-nav__l2">Agência RAHRA</span></a></li>
                    <li><a href="head-designers.html" class="site-nav__link site-nav__link--2l"><span class="site-nav__l1">Head Designers</span><span class="site-nav__l2">Ale &amp; Nat</span></a></li>
                    <li><a href="execucao-full.html" class="site-nav__link site-nav__link--2l"><span class="site-nav__l1">Execução Full</span><span class="site-nav__l2">Turn Key</span></a></li>
                    <li><a href="contact.html" class="site-nav__link site-nav__link--2l"><span class="site-nav__l1">Contact</span><span class="site-nav__l2">Studio</span></a></li>
                </ul>

                <button class="nav-toggle" aria-label="Abrir menu" type="button">
                    <span class="nav-toggle__line"></span>
                    <span class="nav-toggle__line"></span>
                    <span class="nav-toggle__line"></span>
                </button>
            </nav>
        </div>
    </header>

    <div class="mobile-drawer" aria-hidden="true">
        <ul class="mobile-drawer__list">
            <li><a href="index.html" class="mobile-drawer__link mobile-drawer__link--2l">Welcome to<small>Neo.Living</small></a></li>
            <li><a href="work-profile.html" class="mobile-drawer__link mobile-drawer__link--2l">Projetos<small>Work Profile</small></a></li>
            <li><a href="incorporacoes.html" class="mobile-drawer__link mobile-drawer__link--2l">Incorporações<small>Agência RAHRA</small></a></li>
            <li><a href="head-designers.html" class="mobile-drawer__link mobile-drawer__link--2l">Head Designers<small>Ale &amp; Nat</small></a></li>
            <li><a href="execucao-full.html" class="mobile-drawer__link mobile-drawer__link--2l">Execução Full<small>Turn Key</small></a></li>
            <li><a href="contact.html" class="mobile-drawer__link mobile-drawer__link--2l">Contact<small>Studio</small></a></li>
        </ul>
        <div class="mobile-drawer__footer">
            <p><a href="https://wa.me/${WA_NUMBER}" data-wa target="_blank" rel="noopener">WhatsApp +55 21 97630.9999</a></p>
            <p><a href="https://instagram.com/neoliving_br" target="_blank" rel="noopener">@neoliving_br</a></p>
        </div>
    </div>
    `;

    const FOOTER_HTML = `
    <footer class="site-footer">
        <div class="site-footer__inner">
            <div class="site-footer__grid">
                <div>
                    <img class="site-footer__logo" src="assets/logos/lockup-mono-branco.svg" alt="Neo Living" width="160" height="35">
                    <p class="site-footer__tagline">Arquitetura Contemporânea — Design &amp; Lifestyle.</p>
                </div>

                <div>
                    <p class="site-footer__col-title">_ Navegação</p>
                    <ul class="site-footer__list">
                        <li><a href="index.html">Welcome to Neo.Living</a></li>
                        <li><a href="work-profile.html">Projetos · Work Profile</a></li>
                        <li><a href="incorporacoes.html">Incorporações · Agência RAHRA</a></li>
                        <li><a href="head-designers.html">Head Designers · Ale &amp; Nat</a></li>
                        <li><a href="execucao-full.html">Execução Full · Turn Key</a></li>
                        <li><a href="contact.html">Contact · Studio</a></li>
                    </ul>
                </div>

                <div>
                    <p class="site-footer__col-title">_ Contato</p>
                    <ul class="site-footer__list">
                        <li><a href="https://wa.me/${WA_NUMBER}" data-wa target="_blank" rel="noopener">WhatsApp +55 21 97630.9999</a></li>
                        <li><a href="mailto:contato@neoliving.com.br">contato@neoliving.com.br</a></li>
                        <li><a href="https://instagram.com/neoliving_br" target="_blank" rel="noopener">@neoliving_br</a></li>
                    </ul>
                </div>

                <div>
                    <p class="site-footer__col-title">_ Localização</p>
                    <ul class="site-footer__list">
                        <li><span>Rio de Janeiro</span></li>
                        <li><span>Brasil</span></li>
                    </ul>
                </div>
            </div>

            <div class="site-footer__bottom">
                <p>© ${new Date().getFullYear()} Neo Living Arquitetura — Rio de Janeiro · BRA</p>
                <p><a href="privacidade.html">Política de privacidade</a> · <a href="mailto:contato@neoliving.com.br">contato@neoliving.com.br</a></p>
            </div>
        </div>
    </footer>
    `;

    function inject() {
        const headerSlot = document.querySelector('[data-include="header"]');
        const footerSlot = document.querySelector('[data-include="footer"]');

        if (headerSlot) headerSlot.outerHTML = HEADER_HTML;
        if (footerSlot) footerSlot.outerHTML = FOOTER_HTML;

        // Todo link de WhatsApp (menu, rodapé e páginas) ganha mensagem e origem
        document.querySelectorAll('a[data-wa]').forEach(a => { a.href = waLink(); });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', inject);
    } else {
        inject();
    }
})();
