// This database belongs to Talk. A first visit without a save leaves no database.
const database = 'openvez-talk-preferences';
const version = 1;
const store = 'settings';
const key = 'display';

function open(create) {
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
      request.result.createObjectStore(store);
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
  const db = await open(create);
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
