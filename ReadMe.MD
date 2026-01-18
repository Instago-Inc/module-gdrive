# module/gdrive - V8 module

Google Drive keeps documents and files organized for teams and automated workflows. This module gives your workflows a compact, predictable way to manage Drive content without bulky step code.

Use it to list, find, upload, and share files as part of your automations. Learn more at https://instago.ai.

## Technical reference

### Exports
- `configure({ userId? })`
- `list({ maxResults?, parent?, query?, scope? })`
- `search({ query, maxResults?, scope? })`
- `get({ fileId, fields?, scope? })`
- `url({ fileId })`
- `copy({ fileId, name?, parent?, scope? })`
- `upload({ path?, dataBase64?, name?, parent?, mimeType?, scope? })`
- `download({ fileId, outPath, format?, scope? })`
- `mkdir({ name, parent?, scope? })`
- `rename({ fileId, name, scope? })`
- `move({ fileId, parent, scope? })`
- `remove({ fileId, scope? })`
- `permissions({ fileId, scope? })`
- `share({ fileId, email, role?, type?, scope? })`
- `unshare({ fileId, permissionId, scope? })`

### Usage
```js
const gdrive = require('gdrive@latest');

gdrive.configure({ userId: 'me' });
```

### Configuration
- `configure({ userId })` sets the default Google user id for auth (default: `me`).
- `scope` accepts a string or array and is forwarded to `gauth@latest`.
- No module-specific env keys are required or optional.

### Examples
List, search, and metadata:
```js
const gdrive = require('gdrive@latest');

const listRes = await gdrive.list({ maxResults: 10 });
const searchRes = await gdrive.search({ query: 'invoice', maxResults: 10 });
const getRes = await gdrive.get({ fileId: 'FILE_ID' });
const viewUrl = gdrive.url({ fileId: 'FILE_ID' });
```

Create, upload, and download:
```js
const gdrive = require('gdrive@latest');

const folder = await gdrive.mkdir({ name: 'Reports' });
await gdrive.upload({ path: 'reports/report.pdf', parent: folder.data && folder.data.id });
await gdrive.download({ fileId: 'FILE_ID', outPath: 'downloads/file.bin' });
await gdrive.download({ fileId: 'FILE_ID', format: 'pdf', outPath: 'downloads/export.pdf' });
```

Share and manage:
```js
const gdrive = require('gdrive@latest');

await gdrive.rename({ fileId: 'FILE_ID', name: 'New Name' });
await gdrive.move({ fileId: 'FILE_ID', parent: 'DESTINATION_ID' });
await gdrive.permissions({ fileId: 'FILE_ID' });
await gdrive.share({ fileId: 'FILE_ID', email: 'user@example.com', role: 'reader' });
await gdrive.unshare({ fileId: 'FILE_ID', permissionId: 'PERMISSION_ID' });
```
