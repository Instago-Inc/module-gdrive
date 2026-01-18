// Google Drive helper using gauth@latest and Drive REST API.
//
// API (selected):
// - configure({ userId? })
// - list({ maxResults?, parent?, query?, scope? })
// - search({ query, maxResults?, scope? })
// - get({ fileId, fields?, scope? })
// - url({ fileId })
// - copy({ fileId, name?, parent?, scope? })
// - upload({ path, name?, parent?, mimeType?, scope? })
// - download({ fileId, outPath, format?, scope? })
// - mkdir({ name, parent?, scope? })
// - rename({ fileId, name, scope? })
// - move({ fileId, parent, scope? })
// - remove({ fileId, scope? })
// - permissions({ fileId, scope? })
// - share({ fileId, email, role?, type?, scope? })
// - unshare({ fileId, permissionId, scope? })

(function() {
  const httpx = require('http@latest');
  const auth = require('auth@latest');
  const gauth = require('gauth@latest');
  const qs = require('qs@latest');
  const json = require('json@latest');
  const b64 = require('b64@latest');

  const DRIVE_BASE = 'https://www.googleapis.com/drive/v3';
  const UPLOAD_BASE = 'https://www.googleapis.com/upload/drive/v3';
  const DEFAULT_SCOPE = ['drive'];
  const state = { userId: 'me' };

  function configure(opts) {
    if (opts && typeof opts === 'object' && opts.userId) state.userId = String(opts.userId);
  }

  function resolveScope(opts) {
    return (opts && (opts.scope || opts.scopes || opts.services)) || DEFAULT_SCOPE;
  }

  function parseList(value) {
    if (!value) return [];
    if (Array.isArray(value)) return value.map(String).filter(Boolean);
    if (typeof value === 'string') return value.split(/[,\s]+/).map((v) => v.trim()).filter(Boolean);
    return [String(value)];
  }

  async function request({ path, method, params, bodyObj, scope, headers }) {
    const token = await gauth.auth({ scope: resolveScope({ scope }) });
    let url = DRIVE_BASE + '/' + String(path || '').replace(/^\//, '');
    if (params && typeof params === 'object') {
      const q = qs.encode(params);
      if (q) url += '?' + q;
    }
    const baseHeaders = Object.assign({ 'Content-Type': 'application/json' }, auth.bearer(token));
    const res = await httpx.json({ url, method: method || 'GET', headers: Object.assign(baseHeaders, headers || {}), bodyObj });
    const status = res && res.status;
    const ok = res && (typeof res.ok === 'boolean' ? res.ok : !(status >= 400));
    return { ok, status, data: (res && (res.json || res.raw)) || null, raw: res && res.raw };
  }

  async function list({ maxResults, parent, query, scope } = {}) {
    const params = {
      pageSize: maxResults ? Number(maxResults) || 0 : 20,
      fields: 'files(id,name,mimeType,parents,modifiedTime,size,webViewLink,webContentLink)'
    };
    const q = ['trashed = false'];
    if (parent) q.push("'" + String(parent) + "' in parents");
    if (query) q.push('name contains ' + JSON.stringify(String(query)));
    params.q = q.join(' and ');
    return await request({ path: 'files', params, scope });
  }

  async function search({ query, maxResults, scope } = {}) {
    if (!query) return { ok: false, error: 'gdrive.search: query required' };
    return await list({ query, maxResults, scope });
  }

  async function get({ fileId, fields, scope } = {}) {
    if (!fileId) return { ok: false, error: 'gdrive.get: fileId required' };
    const params = {};
    if (fields) params.fields = String(fields);
    return await request({ path: 'files/' + encodeURIComponent(fileId), params, scope });
  }

  function url({ fileId } = {}) {
    if (!fileId) return '';
    return 'https://drive.google.com/file/d/' + String(fileId) + '/view';
  }

  async function copy({ fileId, name, parent, scope } = {}) {
    if (!fileId) return { ok: false, error: 'gdrive.copy: fileId required' };
    const body = {};
    if (name) body.name = String(name);
    if (parent) body.parents = [String(parent)];
    return await request({ path: 'files/' + encodeURIComponent(fileId) + '/copy', method: 'POST', bodyObj: body, scope });
  }

  async function upload({ path, name, parent, mimeType, dataBase64, scope } = {}) {
    if (!path && !dataBase64) return { ok: false, error: 'gdrive.upload: path or dataBase64 required' };
    let payload = dataBase64 || '';
    if (!payload && path) {
      const storage = sys.storage.get('gdrive');
      const file = await storage.read({ path }).catch(() => null);
      if (!file || !file.dataBase64) return { ok: false, error: 'gdrive.upload: file not found' };
      payload = file.dataBase64;
    }
    const meta = { name: name || (path ? String(path).split(/[\\/]/).pop() : 'upload.bin') };
    if (parent) meta.parents = [String(parent)];
    if (mimeType) meta.mimeType = String(mimeType);
    const created = await request({ path: 'files', method: 'POST', bodyObj: meta, scope });
    if (!created.ok || !created.data || !created.data.id) return created;
    const token = await gauth.auth({ scope: resolveScope({ scope }) });
    const url = UPLOAD_BASE + '/files/' + encodeURIComponent(created.data.id) + '?uploadType=media';
    const res = await sys.http.fetch({
      url,
      method: 'PATCH',
      headers: Object.assign({ 'Content-Type': meta.mimeType || 'application/octet-stream' }, auth.bearer(token)),
      bodyBase64: payload
    });
    const text = res && res.text || '';
    const data = json.parseSafe(text, { raw: text });
    const status = res && res.status;
    const ok = status ? status >= 200 && status < 300 : true;
    return { ok, status, data };
  }

  function exportMime(format) {
    const fmt = String(format || '').toLowerCase();
    if (fmt === 'pdf') return 'application/pdf';
    if (fmt === 'docx') return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    if (fmt === 'pptx') return 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
    if (fmt === 'xlsx') return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    return '';
  }

  async function download({ fileId, outPath, format, scope } = {}) {
    if (!fileId) return { ok: false, error: 'gdrive.download: fileId required' };
    if (!outPath) return { ok: false, error: 'gdrive.download: outPath required' };
    const token = await gauth.auth({ scope: resolveScope({ scope }) });
    let url = DRIVE_BASE + '/files/' + encodeURIComponent(fileId) + '?alt=media';
    const mime = format ? exportMime(format) : '';
    if (mime) url = DRIVE_BASE + '/files/' + encodeURIComponent(fileId) + '/export?mimeType=' + encodeURIComponent(mime);
    const res = await sys.http.fetch({ url, method: 'GET', headers: auth.bearer(token) });
    const text = res && res.text || '';
    const status = res && res.status;
    const ok = status ? status >= 200 && status < 300 : true;
    if (!ok) return { ok, status, data: text };
    const storage = sys.storage.get('gdrive');
    await storage.save({ path: outPath, dataBase64: b64.encodeAscii(text) });
    return { ok: true, status, outPath };
  }

  async function mkdir({ name, parent, scope } = {}) {
    if (!name) return { ok: false, error: 'gdrive.mkdir: name required' };
    const body = { name: String(name), mimeType: 'application/vnd.google-apps.folder' };
    if (parent) body.parents = [String(parent)];
    return await request({ path: 'files', method: 'POST', bodyObj: body, scope });
  }

  async function rename({ fileId, name, scope } = {}) {
    if (!fileId || !name) return { ok: false, error: 'gdrive.rename: fileId/name required' };
    return await request({ path: 'files/' + encodeURIComponent(fileId), method: 'PATCH', bodyObj: { name: String(name) }, scope });
  }

  async function move({ fileId, parent, scope } = {}) {
    if (!fileId || !parent) return { ok: false, error: 'gdrive.move: fileId/parent required' };
    const current = await get({ fileId, fields: 'parents', scope });
    if (!current.ok) return current;
    const parents = (current.data && current.data.parents) ? current.data.parents : [];
    const params = {
      addParents: String(parent),
      removeParents: parseList(parents).join(',')
    };
    return await request({ path: 'files/' + encodeURIComponent(fileId), method: 'PATCH', params, scope });
  }

  async function remove({ fileId, scope } = {}) {
    if (!fileId) return { ok: false, error: 'gdrive.remove: fileId required' };
    return await request({ path: 'files/' + encodeURIComponent(fileId), method: 'DELETE', scope });
  }

  async function permissions({ fileId, scope } = {}) {
    if (!fileId) return { ok: false, error: 'gdrive.permissions: fileId required' };
    return await request({ path: 'files/' + encodeURIComponent(fileId) + '/permissions', params: { fields: '*' }, scope });
  }

  async function share({ fileId, email, role, type, scope } = {}) {
    if (!fileId || !email) return { ok: false, error: 'gdrive.share: fileId/email required' };
    const body = {
      type: type || 'user',
      role: role || 'reader',
      emailAddress: String(email)
    };
    return await request({ path: 'files/' + encodeURIComponent(fileId) + '/permissions', method: 'POST', bodyObj: body, scope });
  }

  async function unshare({ fileId, permissionId, scope } = {}) {
    if (!fileId || !permissionId) return { ok: false, error: 'gdrive.unshare: fileId/permissionId required' };
    return await request({ path: 'files/' + encodeURIComponent(fileId) + '/permissions/' + encodeURIComponent(permissionId), method: 'DELETE', scope });
  }

  module.exports = {
    configure,
    list,
    search,
    get,
    url,
    copy,
    upload,
    download,
    mkdir,
    rename,
    move,
    remove,
    permissions,
    share,
    unshare
  };
})();
