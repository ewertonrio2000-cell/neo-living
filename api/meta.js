/* =========================================================
   NEO.LIVING — API DE CONVERSÕES DA META (função da Vercel)

   Recebe do navegador (js/medicao.js) os eventos Contact e ViewContent,
   só de quem aceitou os cookies de medição, e repassa à Meta pelo servidor
   com o mesmo event_id do pixel (a Meta junta os dois e conta uma vez).

   Variáveis na Vercel (Settings → Environment Variables), nunca no código:
     META_PIXEL_ID          ID do conjunto de dados (público)
     META_CAPI_TOKEN        token de acesso da API de Conversões (secreto)
     META_TEST_EVENT_CODE   opcional: código TEST... da aba "Eventos de teste"
     META_GRAPH_VERSION     opcional: versão da Graph API (padrão v24.0)
   Sem PIXEL_ID ou TOKEN, a função responde 204 e não faz nada.
   ========================================================= */

const EVENTOS = new Set(['Contact', 'ViewContent']);
const ORIGENS = ['https://neoliving.com.br', 'https://www.neoliving.com.br'];

function origemPermitida(url) {
    if (!url) return false;
    try {
        const u = new URL(url);
        if (ORIGENS.includes(u.origin)) return true;
        // prévias da própria Vercel (neo-living-*.vercel.app)
        return u.protocol === 'https:' && /^neo-living[a-z0-9-]*\.vercel\.app$/.test(u.hostname);
    } catch (e) { return false; }
}

function texto(v, max) {
    return typeof v === 'string' ? v.slice(0, max) : '';
}

module.exports = async (req, res) => {
    if (req.method !== 'POST') {
        res.setHeader('Allow', 'POST');
        return res.status(405).end();
    }

    const pixel = process.env.META_PIXEL_ID;
    const token = process.env.META_CAPI_TOKEN;
    if (!pixel || !token) return res.status(204).end();

    let corpo = req.body;
    if (typeof corpo === 'string') { try { corpo = JSON.parse(corpo); } catch (e) { corpo = null; } }
    if (!corpo || typeof corpo !== 'object') return res.status(400).json({ ok: false });

    const nome = texto(corpo.event_name, 40);
    const eventId = texto(corpo.event_id, 64);
    const pagina = texto(corpo.event_source_url, 500);
    const origem = req.headers.origin || req.headers.referer || '';

    if (!EVENTOS.has(nome) || !/^[A-Za-z0-9-]{8,64}$/.test(eventId)) return res.status(400).json({ ok: false });
    if (!origemPermitida(pagina) || !origemPermitida(origem)) return res.status(403).json({ ok: false });

    const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.headers['x-real-ip'] || '';
    const userData = { client_user_agent: texto(req.headers['user-agent'], 400) };
    if (ip) userData.client_ip_address = ip;
    const fbp = texto(corpo.fbp, 200), fbc = texto(corpo.fbc, 400);
    if (/^fb\.\d\.\d+\.[\w.-]+$/.test(fbp)) userData.fbp = fbp;
    if (/^fb\.\d\.\d+\..+$/.test(fbc)) userData.fbc = fbc;

    const extra = corpo.custom_data && typeof corpo.custom_data === 'object' ? corpo.custom_data : {};
    const customData = {};
    if (extra.content_name) customData.content_name = texto(extra.content_name, 120);
    if (Array.isArray(extra.content_ids)) customData.content_ids = extra.content_ids.slice(0, 5).map(x => texto(String(x), 80));
    if (extra.content_type === 'product') customData.content_type = 'product';

    const payload = {
        data: [{
            event_name: nome,
            event_time: Math.floor(Date.now() / 1000),
            event_id: eventId,
            action_source: 'website',
            event_source_url: pagina,
            user_data: userData,
            custom_data: customData
        }],
        access_token: token
    };
    if (process.env.META_TEST_EVENT_CODE) payload.test_event_code = process.env.META_TEST_EVENT_CODE;

    const versao = process.env.META_GRAPH_VERSION || 'v24.0';
    try {
        const r = await fetch(`https://graph.facebook.com/${versao}/${encodeURIComponent(pixel)}/events`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
            signal: AbortSignal.timeout(6000)
        });
        if (!r.ok) {
            const erro = await r.text().catch(() => '');
            console.error('[meta-capi] a Meta recusou', r.status, erro.slice(0, 500));
            return res.status(502).json({ ok: false });
        }
        return res.status(200).json({ ok: true });
    } catch (e) {
        console.error('[meta-capi] falha de rede', e && e.message);
        return res.status(502).json({ ok: false });
    }
};
