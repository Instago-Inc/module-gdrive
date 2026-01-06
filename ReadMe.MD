# module/gdrive - V8 module

Google Drive is a central place to keep files and folders in sync across teams and workflows. This module gives your automations a simple, consistent way to work with Drive content when you need it, without pulling heavy logic into steps.

It is designed to be straightforward and dependable for everyday file tasks like listing, searching, uploading, and sharing. Learn more about Instago at https://instago.ai.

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

// Optional: set a default user for auth (defaults to "me").
gdrive.configure({ userId: 'me' });
```

### Configuration
- `configure({ userId })` sets the default Google user id used for auth.
- `scope` may be a string or array and is passed to `gauth@latest` internally.

### Examples
List, search, and metadata:
```js
const gdrive = require('gdrive@latest');

const listRes = await gdrive.list({ maxResults: 20 });
const searchRes = await gdrive.search({ query: 'invoice', maxResults: 20 });
const getRes = await gdrive.get({ fileId: 'FILE_ID' });
const viewUrl = gdrive.url({ fileId: 'FILE_ID' });
```

Upload and download:
```js
const gdrive = require('gdrive@latest');

await gdrive.upload({ path: 'reports/report.pdf', parent: 'FOLDER_ID' });
await gdrive.upload({ dataBase64: 'BASE64_DATA', name: 'report.pdf', mimeType: 'application/pdf' });
await gdrive.download({ fileId: 'FILE_ID', outPath: 'downloads/file.bin' });
await gdrive.download({ fileId: 'FILE_ID', format: 'pdf', outPath: 'downloads/export.pdf' });
```

Organize and share:
```js
const gdrive = require('gdrive@latest');

await gdrive.mkdir({ name: 'New Folder', parent: 'PARENT_ID' });
await gdrive.rename({ fileId: 'FILE_ID', name: 'New Name' });
await gdrive.move({ fileId: 'FILE_ID', parent: 'DESTINATION_ID' });
await gdrive.permissions({ fileId: 'FILE_ID' });
await gdrive.share({ fileId: 'FILE_ID', email: 'user@example.com', role: 'reader' });
await gdrive.unshare({ fileId: 'FILE_ID', permissionId: 'PERMISSION_ID' });
```

### Storage behavior
- `upload` reads from `sys.storage.get('gdrive')` when `path` is provided.
- `download` saves to `sys.storage.get('gdrive')` at `outPath`.
