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
    request.onerror = (event) => {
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

// The portal and Talk share an origin only in the combined Pages build.
// Read display keys individually. Never import a turn or write on first use.
export function portalSettings() {
  const defaults = { locale: '', textLevel: 0, highContrast: false, reduceMotion: false };
  if (!document.documentElement.hasAttribute('data-ov-portal')) return defaults;
  try {
    const language = localStorage.getItem('ov-lang');
    const level = localStorage.getItem('ov-level');
    return {
      locale: language === 'pt' ? 'pt-BR' : language === 'en' ? 'en' : '',
      textLevel: /^[0-8]$/.test(level) ? Number(level) : 0,
      highContrast: localStorage.getItem('ov-contrast') === '1',
      reduceMotion: localStorage.getItem('ov-quiet') === '1',
    };
  } catch {
    return defaults;
  }
}

function decode(value) {
  if (
    value == null ||
    Object.getPrototypeOf(value) !== Object.prototype ||
    Object.keys(value).length !== 4 ||
    !['locale', 'highContrast', 'reduceMotion'].every((k) => Object.hasOwn(value, k)) ||
    !['pt-BR', 'en'].includes(value.locale) ||
    typeof value.highContrast !== 'boolean' ||
    typeof value.reduceMotion !== 'boolean'
  )
    return;

  // Existing installations store a 100% / 200% toggle. Intermediate sizes
  // use the portal's 12.5 percentage point steps instead of rounding up.
  if (Object.hasOwn(value, 'largeText') && typeof value.largeText === 'boolean') {
    return { ...value, textLevel: value.largeText ? 8 : 0 };
  }
  if (
    Object.hasOwn(value, 'textLevel') &&
    Number.isInteger(value.textLevel) &&
    value.textLevel > 0 &&
    value.textLevel < 8
  )
    return value;
}

export async function loadSettings() {
  return decode(await access('readonly', false, (settings) => settings.get(key)));
}

export async function saveSettings(locale, textLevel, highContrast, reduceMotion) {
  const size = textLevel === 0 || textLevel === 8 ? { largeText: textLevel === 8 } : { textLevel };
  const value = { locale, ...size, highContrast, reduceMotion };
  if (!decode(value)) throw new TypeError('Invalid display settings');
  await access('readwrite', true, (settings) => settings.put(value, key));
}

export async function clearSettings() {
  await access('readwrite', false, (settings) => settings.delete(key));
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
        const documentAt = (i) => (typeof values.at(i) === 'string' ? values.at(i) : '');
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
