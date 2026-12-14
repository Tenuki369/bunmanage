'use strict';

const PRODUCTS = {
  capital: 'Capital Operations',
  logistics: 'Logistics & Fleet',
  specialist: 'Specialist Work',
};
const STACKS = [
  'QuickBooks / spreadsheets',
  'ERP plus manual approvals',
  'TMS plus finance exports',
  'Custom internal system',
];
const EMAIL = /^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,63}$/;
const UUID = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const ROUTE_ACTION = 'send_enquiry';
const LIMIT = 4096;

function settings(env) {
  const from = env.ENQUIRY_FROM || '';
  const to = env.ENQUIRY_TO || '';
  const configured = env.VERCEL_ENV !== 'preview' && env.ENQUIRY_ENABLED === '1' && EMAIL.test(from) && EMAIL.test(to)
    && Boolean(env.RESEND_API_KEY && env.TURNSTILE_SECRET_KEY && env.TURNSTILE_SITE_KEY);
  const allowed = new Set(['https://bunmanage.com','https://www.bunmanage.com']);
  // Only deployment-specific preview URLs, never client-supplied hosts.
  if (env.VERCEL_ENV === 'preview' && env.VERCEL_URL) allowed.add('https://'+env.VERCEL_URL);
  return { configured, from, to, allowed };
}

function normalize(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  const { email, product, products, stack, volume, requestId, token, website } = body;
  if (typeof email !== 'string' || email.length > 254 || !EMAIL.test(email)
    || typeof product !== 'string' || !Object.hasOwn(PRODUCTS,product) || !Array.isArray(products)
    || products.length < 1 || products.length > 3 || new Set(products).size !== products.length
    || !products.includes(product) || products.some(name => typeof name !== 'string' || !Object.hasOwn(PRODUCTS,name))
    || !STACKS.includes(stack) || !Number.isInteger(volume) || volume < 0 || volume > 100
    || typeof requestId !== 'string' || !UUID.test(requestId)
    || typeof token !== 'string' || !token.length || token.length > 2048
    || website !== '') return null;
  return { email,product,products:[...products],stack,volume,requestId,token };
}

function createHandler({ env = process.env, request = fetch } = {}) {
  return async function enquiry(req,res) {
    const finish = (status, data) => {
      res.statusCode = status;
      res.setHeader('Cache-Control','private, no-store');
      res.setHeader('X-Content-Type-Options','nosniff');
      res.setHeader('Content-Type','application/json; charset=utf-8');
      res.end(JSON.stringify(data));
    };
    const cfg = settings(env);
    if (req.method === 'GET') {
      return finish(200, cfg.configured ? {available:true, siteKey:env.TURNSTILE_SITE_KEY} : {available:false});
    }
    if (req.method !== 'POST') {
      res.setHeader('Allow','GET, POST');
      return finish(405,{error:'method_not_allowed'});
    }
    const origin = req.headers.origin;
    if (!cfg.allowed.has(origin)) return finish(403,{error:'origin_not_allowed'});
    if (!cfg.configured) return finish(503,{error:'delivery_not_configured'});
    if (!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] || '')) return finish(415,{error:'json_required'});
    if (Number(req.headers['content-length']) > LIMIT) return finish(413,{error:'request_too_large'});
    let input;
    try {
      let body = req.body;
      if (body === undefined) {
        const parts = [];
        let size = 0;
        for await (const part of req) {
          const bytes = Buffer.isBuffer(part) ? part : Buffer.from(part);
          size += bytes.length;
          if (size > LIMIT) return finish(413,{error:'request_too_large'});
          parts.push(bytes);
        }
        body = Buffer.concat(parts).toString('utf8');
      }
      if (typeof body === 'string') {
        if (Buffer.byteLength(body) > LIMIT) return finish(413,{error:'request_too_large'});
        body = JSON.parse(body);
      }
      if (Buffer.byteLength(JSON.stringify(body) || '') > LIMIT) return finish(413,{error:'request_too_large'});
      input = normalize(body);
    } catch {
      return finish(400,{error:'invalid_request'});
    }
    if (!input) return finish(400,{error:'invalid_request'});
    try {
      const verification = await request('https://challenges.cloudflare.com/turnstile/v0/siteverify',{
        method:'POST',
        body:new URLSearchParams({secret:env.TURNSTILE_SECRET_KEY,response:input.token}),
        signal:AbortSignal.timeout(4500),
      });
      if (!verification.ok) return finish(503,{error:'verification_unavailable'});
      const result = await verification.json();
      if (!result.success || result.action !== ROUTE_ACTION || result.hostname !== new URL(origin).hostname) {
        return finish(422,{error:'verification_failed'});
      }
      const plan = input.products.length >= 3 || input.volume > 50 ? 'Network'
        : input.products.length >= 2 || input.volume > 5 ? 'Growth' : 'Starter';
      const volume = input.volume === 0 ? 'Under $1M' : input.volume === 100 ? '$100M+' : '$'+input.volume+'M';
      const text = [
        'New BunManage access request',
        '',
        'Work email: '+input.email,
        'Starting product: '+PRODUCTS[input.product],
        'Products: '+input.products.map(key=>PRODUCTS[key]).join(', '),
        'Monthly value of work in scope: '+volume,
        'Current system: '+input.stack,
        'Estimated plan: '+plan,
        'Reference: '+input.requestId,
      ].join('\n');
      const sent = await request('https://api.resend.com/emails',{
        method:'POST',
        headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':'bunmanage/enquiry/'+input.requestId},
        body:JSON.stringify({from:'BunManage Enquiries <'+cfg.from+'>',to:[cfg.to],reply_to:input.email,subject:'New BunManage access request',text}),
        signal:AbortSignal.timeout(5000),
      });
      if (!sent.ok) return finish(503,{error:'delivery_unconfirmed'});
      const accepted = await sent.json();
      if (typeof accepted.id !== 'string' || !accepted.id) return finish(503,{error:'delivery_unconfirmed'});
      return finish(202,{accepted:true,reference:input.requestId});
    } catch {
      return finish(503,{error:'delivery_unconfirmed'});
    }
  };
}

module.exports = createHandler();
module.exports.createHandler = createHandler;
