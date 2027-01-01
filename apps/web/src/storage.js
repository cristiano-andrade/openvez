// Open each database only for one operation. Reading never creates a database.
const database = 'openvez-talk-preferences';
const version = 1;
const store = 'settings';
const key = 'display';

function open(database, store, create) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(database, version);
    let blocked = false;
    request.onblocked = () => {
      // A blocked request can still run later, after a different tab closes.
      blocked = true;
      reject(new Error('blocked'));
    };
    request.onupgradeneeded = () => {
      if (blocked || !create) {
        request.transaction.abort();
        resolve(null);
        return;
      }
      request.result.createObjectStore(store, { autoIncrement: store === revisions });
    };
    request.onerror = event => {
      event.preventDefault();
      reject(request.error);
    };
    request.onsuccess = () => {
      if (blocked) request.result.close();
      else resolve(request.result);
    };
  });
}

async function access(mode, create, operation) {
  const db = await open(database, store, create);
  if (!db) return;
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction(store, mode);
      transaction.onabort = () => reject(transaction.error);
      const request = operation(transaction.objectStore(store));
      // A successful request can still be rolled back by the transaction.
      transaction.oncomplete = () => resolve(request.result);
    });
  } finally {
    db.close();
  }
}

function valid(value) {
  return value != null && Object.getPrototypeOf(value) === Object.prototype &&
    Object.keys(value).length === 4 &&
    ['locale', 'largeText', 'highContrast', 'reduceMotion'].every(k => Object.hasOwn(value, k)) &&
    (value.locale === 'pt-BR' || value.locale === 'en') &&
    typeof value.largeText === 'boolean' &&
    typeof value.highContrast === 'boolean' &&
    typeof value.reduceMotion === 'boolean';
}

export async function loadSettings() {
  const value = await access('readonly', false, settings => settings.get(key));
  if (valid(value)) return value;
}

export async function saveSettings(locale, largeText, highContrast, reduceMotion) {
  const value = { locale, largeText, highContrast, reduceMotion };
  if (!valid(value)) throw new TypeError('Invalid display settings');
  await access('readwrite', true, settings => settings.put(value, key));
}

export async function clearSettings() {
  await access('readwrite', false, settings => settings.delete(key));
}

// Keep board data and display preferences in independent databases.
const boards = 'openvez-talk-boards';
const revisions = 'revisions';

export async function loadBoard() {
  const db = await open(boards, revisions, false);
  if (!db) return { revision: 0 };
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(revisions, 'readonly');
      const store = tx.objectStore(revisions);
      const keys = store.getAllKeys();
      const rows = store.getAll();
      tx.onabort = () => reject(tx.error);
      tx.oncomplete = () => {
        // A reset leaves only a null marker. All other rows must pass Rust validation.
        const revision = keys.result.at(-1) ?? 0;
        if (!Number.isSafeInteger(revision) || revision < 0) return reject();
        const values = rows.result;
        if (!values.length || (values.length === 1 && values[0] === null)) {
          return resolve({ revision });
        }
        const documentAt = i => typeof values.at(i) === 'string' ? values.at(i) : '';
        resolve({ revision, latest: documentAt(-1), previous: documentAt(-2) });
      };
    });
  } finally {
    db.close();
  }
}

// IndexedDB serializes readwrite transactions across tabs. Check the latest
// key inside the write transaction, including on first save and after reset.
// clear() preserves the key generator, so a stale tab cannot reuse a revision.
export async function saveBoard(expected, next, previous) {
  const db = await open(boards, revisions, true);
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(revisions, 'readwrite');
      const store = tx.objectStore(revisions);
      const head = store.openKeyCursor(null, 'prev');
      let saved;
      head.onsuccess = () => {
        if ((head.result?.key ?? 0) !== expected) return;
        try {
          store.clear();
          if (next != null && previous != null) store.add(previous);
          saved = store.add(next ?? null);
        } catch (error) {
          tx.abort();
          reject(error);
        }
      };
      tx.onabort = () => reject(tx.error);
      tx.oncomplete = () => resolve(saved ? saved.result : 0);
    });
  } catch (error) {
    throw error?.name === 'QuotaExceededError' ? 'quota' : 'unavailable';
  } finally {
    db.close();
  }
}
