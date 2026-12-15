/* =========================================================
   NEO.LIVING — MEDIÇÃO DE ANÚNCIOS (com consentimento)

   Enquanto os IDs abaixo estiverem vazios, este arquivo não faz nada:
   não mostra aviso, não grava cookie, não carrega script de terceiro.

   Com um ID preenchido:
   - mostra o aviso de cookies até o visitante aceitar ou recusar;
   - só depois de "Aceitar" carrega o Pixel da Meta e/ou a tag do Google;
   - mede PageView, ViewContent (página de projeto) e Contact (WhatsApp);
   - manda o Contact e o ViewContent também pelo servidor (api/meta.js,
     API de Conversões), com o mesmo event_id, para a Meta não contar duas vezes.

   O token da API de Conversões NUNCA fica aqui: ele vai nas variáveis da
   Vercel (META_PIXEL_ID e META_CAPI_TOKEN). O ID do pixel é público.
   ========================================================= */

(() => {
    'use strict';

    // ---------- IDs públicos (preencher quando as contas existirem) ----------
    const CONFIG = {
        metaPixelId: '2281410396113942', // conjunto de dados "Neo Living site" (portfólio Neo Living, criado em 01/12/2026)
        ga4Id: '',                // ex.: 'G-XXXXXXXXXX'
        googleAdsId: '',          // ex.: 'AW-123456789'
        googleAdsContactLabel: '' // rótulo da conversão "Contato no WhatsApp" no Google Ads
    };

    const ATIVO = !!(CONFIG.metaPixelId || CONFIG.ga4Id || CONFIG.googleAdsId);
    const CHAVE = 'nl_consentimento';
    const VERSAO = 1;

    // ---------- consentimento ----------
    function lerEscolha() {
        try {
            const v = JSON.parse(localStorage.getItem(CHAVE) || 'null');
            return v && v.v === VERSAO ? v.medicao : null;
        } catch (e) { return null; }
    }
    function gravarEscolha(aceitou) {
        try { localStorage.setItem(CHAVE, JSON.stringify({ v: VERSAO, medicao: !!aceitou, em: new Date().toISOString() })); } catch (e) {}
    }

    // ---------- utilidades ----------
    function novoId() {
        try { if (crypto.randomUUID) return crypto.randomUUID(); } catch (e) {}
        return 'nl-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
    }
    function lerCookie(nome) {
        const m = document.cookie.match(new RegExp('(?:^|; )' + nome + '=([^;]*)'));
        return m ? decodeURIComponent(m[1]) : '';
    }
    // _fbc a partir do fbclid do anúncio (formato da Meta: fb.1.<milissegundos>.<fbclid>), guardado por 90 dias
    function gravarFbc() {
        try {
            const fbclid = new URLSearchParams(location.search).get('fbclid');
            if (fbclid && !lerCookie('_fbc')) {
                document.cookie = '_fbc=' + encodeURIComponent('fb.1.' + Date.now() + '.' + fbclid) + '; max-age=7776000; path=/; SameSite=Lax' + (location.protocol === 'https:' ? '; Secure' : '');
            }
        } catch (e) {}
    }
    function paginaDeProjeto() {
        if (!/project(\.html)?$/.test(location.pathname.replace(/\/$/, ''))) return '';
        return new URLSearchParams(location.search).get('id') || '';
    }

    // ---------- carregadores (só depois do "Aceitar") ----------
    let carregado = false;
    function carregarMeta() {
        if (!CONFIG.metaPixelId) return;
        /* eslint-disable */
        !function (f, b, e, v, n, t, s) {
            if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
            if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = [];
            t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
        }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
        /* eslint-enable */
        window.fbq('init', CONFIG.metaPixelId);
    }
    function carregarGoogle() {
        const id = CONFIG.ga4Id || CONFIG.googleAdsId;
        if (!id) return;
        const s = document.createElement('script');
        s.async = true;
        s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id);
        document.head.appendChild(s);
        window.dataLayer = window.dataLayer || [];
        window.gtag = function () { window.dataLayer.push(arguments); };
        window.gtag('consent', 'default', { ad_storage: 'granted', analytics_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'granted' });
        window.gtag('js', new Date());
        if (CONFIG.ga4Id) window.gtag('config', CONFIG.ga4Id);
        if (CONFIG.googleAdsId) window.gtag('config', CONFIG.googleAdsId);
    }

    // ---------- eventos ----------
    function enviarServidor(nome, eventId, dados) {
        if (!CONFIG.metaPixelId) return;
        const corpo = JSON.stringify({
            event_name: nome,
            event_id: eventId,
            event_source_url: location.href,
            fbp: lerCookie('_fbp'),
            fbc: lerCookie('_fbc'),
            custom_data: dados || {}
        });
        try {
            if (navigator.sendBeacon && navigator.sendBeacon('/api/meta', new Blob([corpo], { type: 'application/json' }))) return;
        } catch (e) {}
        try { fetch('/api/meta', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: corpo, keepalive: true }); } catch (e) {}
    }

    function medir(nome, dados) {
        if (!carregado) return;
        const eventId = novoId();
        if (window.fbq) window.fbq('track', nome, dados || {}, { eventID: eventId });
        if (window.gtag) {
            if (nome === 'Contact') {
                window.gtag('event', 'contact', { method: 'whatsapp' });
                if (CONFIG.googleAdsId && CONFIG.googleAdsContactLabel) window.gtag('event', 'conversion', { send_to: CONFIG.googleAdsId + '/' + CONFIG.googleAdsContactLabel });
            } else if (nome === 'ViewContent') {
                window.gtag('event', 'view_item', { items: [{ item_id: (dados && dados.content_ids && dados.content_ids[0]) || '' }] });
            }
        }
        if (nome === 'Contact' || nome === 'ViewContent') enviarServidor(nome, eventId, dados);
    }

    function ligar() {
        if (carregado) return;
        carregado = true;
        gravarFbc();
        carregarMeta();
        carregarGoogle();
        if (window.fbq) window.fbq('track', 'PageView', {}, { eventID: novoId() });
        const projeto = paginaDeProjeto();
        if (projeto) medir('ViewContent', { content_ids: [projeto], content_type: 'product', content_name: projeto });
    }

    // Clique em qualquer link de WhatsApp (menu, rodapé, contato) e envio do formulário (que abre o WhatsApp)
    document.addEventListener('click', (e) => {
        const a = e.target.closest && e.target.closest('a[href*="wa.me"], a[href*="api.whatsapp.com"]');
        if (a) medir('Contact', { content_name: 'whatsapp' });
    }, true);
    document.addEventListener('submit', (e) => {
        if (e.target && e.target.id === 'contact-form' && e.target.checkValidity && e.target.checkValidity()) medir('Contact', { content_name: 'formulario' });
    }, true);

    // ---------- aviso de cookies ----------
    const CSS = `
    .nl-cookies{position:fixed;z-index:9999;left:max(16px,env(safe-area-inset-left,0px));bottom:calc(16px + env(safe-area-inset-bottom,0px));max-width:min(420px,calc(100vw - 32px));background:#0A0A0A;color:#F2F4F3;border:1px solid rgba(163,178,172,.35);box-shadow:0 12px 40px rgba(0,0,0,.5);padding:20px 22px;font-family:'Jost','Oswald',-apple-system,sans-serif;font-size:14px;line-height:1.5}
    .nl-cookies[hidden]{display:none}
    .nl-cookies__t{font-family:'Oswald','Josefin Sans',sans-serif;text-transform:uppercase;letter-spacing:.08em;font-size:12px;color:#D9BC85;margin:0 0 8px}
    .nl-cookies p{margin:0 0 14px;color:#A3B2AC}
    .nl-cookies a{color:#F2F4F3;text-decoration:underline;text-underline-offset:3px}
    .nl-cookies__b{display:flex;gap:8px;flex-wrap:wrap}
    .nl-cookies button{font:inherit;font-size:13px;letter-spacing:.06em;text-transform:uppercase;padding:10px 18px;cursor:pointer;border:1px solid #F2C12E;background:#F2C12E;color:#0A0A0A}
    .nl-cookies button.nl-cookies__nao{background:transparent;color:#F2F4F3;border-color:rgba(163,178,172,.5)}
    .nl-cookies button:focus-visible{outline:2px solid #F2C12E;outline-offset:2px}
    .nl-cookies-prefs{background:none;border:0;padding:0;font:inherit;color:inherit;text-decoration:underline;text-underline-offset:3px;cursor:pointer}`;

    let estiloPosto = false;
    function estilo() {
        if (estiloPosto) return;
        estiloPosto = true;
        const st = document.createElement('style');
        st.textContent = CSS;
        document.head.appendChild(st);
    }

    // Revogação: apaga os cookies de medição já gravados (Meta e Google)
    function apagarCookiesDeMedicao() {
        const host = location.hostname;
        const partes = host.split('.');
        const dominios = ['', host, '.' + host];
        if (partes.length > 2) dominios.push('.' + partes.slice(-3).join('.'), '.' + partes.slice(-2).join('.'));
        document.cookie.split('; ').map(c => c.split('=')[0]).filter(n => /^(_fbp|_fbc|_ga|_ga_.+|_gcl_.+|_gid)$/.test(n)).forEach(n => {
            dominios.forEach(d => { document.cookie = n + '=; max-age=0; path=/' + (d ? '; domain=' + d : ''); });
        });
    }

    let aviso = null;
    function mostrarAviso() {
        estilo();
        if (!aviso) {
            aviso = document.createElement('div');
            aviso.className = 'nl-cookies';
            aviso.setAttribute('role', 'dialog');
            aviso.setAttribute('aria-label', 'Aviso de cookies');
            aviso.innerHTML =
                '<p class="nl-cookies__t">Cookies</p>' +
                '<p>Usamos cookies de medição da Meta e do Google para saber quais anúncios trazem visitas e conversas. Só ligamos se você aceitar. <a href="privacidade.html#cookies">Política de privacidade</a>.</p>' +
                '<div class="nl-cookies__b"><button type="button" class="nl-cookies__sim">Aceitar</button><button type="button" class="nl-cookies__nao">Recusar</button></div>';
            document.body.appendChild(aviso);
            aviso.querySelector('.nl-cookies__sim').addEventListener('click', () => { gravarEscolha(true); aviso.hidden = true; ligar(); });
            aviso.querySelector('.nl-cookies__nao').addEventListener('click', () => {
                const antes = lerEscolha();
                gravarEscolha(false);
                aviso.hidden = true;
                if (antes === true) { apagarCookiesDeMedicao(); location.reload(); } // revogação: recarrega sem os scripts de terceiros
            });
        }
        aviso.hidden = false;
        const sim = aviso.querySelector('.nl-cookies__sim');
        if (sim) sim.focus({ preventScroll: true });
    }

    // Link "Preferências de cookies" no rodapé (o rodapé é injetado por partials.js)
    function linkNoRodape() {
        const linha = document.querySelector('.site-footer__bottom p:last-child');
        if (!linha || linha.querySelector('.nl-cookies-prefs')) return;
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'nl-cookies-prefs';
        b.textContent = 'Preferências de cookies';
        b.addEventListener('click', mostrarAviso);
        linha.appendChild(document.createTextNode(' · '));
        linha.appendChild(b);
    }

    function iniciar() {
        if (!ATIVO) return;
        estilo();
        linkNoRodape();
        const escolha = lerEscolha();
        if (escolha === true) ligar();
        else if (escolha === null) mostrarAviso();
    }

    window.NL_MEDICAO = { ativo: ATIVO, preferencias: () => ATIVO && mostrarAviso() };

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
    else iniciar();
})();
