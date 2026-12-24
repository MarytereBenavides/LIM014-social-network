// An in-memory stand-in for the parts of Firebase SDK 8 that the app uses. The demo and the tests
// run the real screens against it, so they need no network and never touch the real project.
const later = (work) => new Promise((resolve, reject) => {
  setTimeout(() => {
    try {
      resolve(work());
    } catch (error) {
      reject(error);
    }
  });
});

const fail = (code) => {
  throw Object.assign(new Error(code), { code });
};

const SERVER_TIME = Symbol('serverTimestamp');

export const createFakeFirebase = ({
  createUrl = (path) => `https://files.example.com/${path}`,
} = {}) => {
  const accounts = new Map();
  const documents = new Map();
  const files = new Map();
  const listeners = new Set();
  const authListeners = new Set();
  const failures = new Set();
  const sentEmails = [];
  let currentUser = null;
  let nextId = 1;
  let clock = Date.UTC(2026, 11, 24, 12);

  const failIfAsked = (operation) => {
    if (failures.delete(operation)) fail(operation === 'upload' ? 'storage/unauthorized' : 'permission-denied');
  };
  const tick = () => {
    clock += 60000;
    return clock;
  };
  const timestamp = (time) => ({ toMillis: () => time });

  // Auth
  const setCurrentUser = (user) => {
    currentUser = user;
    authListeners.forEach((listener) => setTimeout(() => listener(user)));
  };

  const createAccount = ({
    email, password, displayName = null, photoURL = null, emailVerified = false,
  }) => {
    const user = {
      uid: `user-${nextId}`,
      email,
      displayName,
      photoURL,
      emailVerified,
      updateProfile: (changes) => later(() => { Object.assign(user, changes); }),
      sendEmailVerification: () => later(() => { sentEmails.push({ type: 'verify', email }); }),
    };
    nextId += 1;
    accounts.set(email, { user, password });
    return user;
  };

  const auth = () => ({
    get currentUser() { return currentUser; },
    onAuthStateChanged: (listener) => {
      authListeners.add(listener);
      setTimeout(() => listener(currentUser));
      return () => authListeners.delete(listener);
    },
    createUserWithEmailAndPassword: (email, password) => later(() => {
      if (accounts.has(email)) fail('auth/email-already-in-use');
      if (password.length < 6) fail('auth/weak-password');
      const user = createAccount({ email, password });
      setCurrentUser(user);
      return { user };
    }),
    signInWithEmailAndPassword: (email, password) => later(() => {
      const account = accounts.get(email);
      if (!account) fail('auth/user-not-found');
      if (account.password !== password) fail('auth/wrong-password');
      setCurrentUser(account.user);
      return { user: account.user };
    }),
    signInWithPopup: () => later(() => {
      if (failures.delete('popup')) fail('auth/popup-closed-by-user');
      const email = 'google@example.com';
      const user = accounts.get(email)?.user
        || createAccount({ email, displayName: 'Gina Google', emailVerified: true });
      setCurrentUser(user);
      return { user };
    }),
    sendPasswordResetEmail: (email) => later(() => {
      if (!accounts.has(email)) fail('auth/user-not-found');
      sentEmails.push({ type: 'reset', email });
    }),
    signOut: () => later(() => setCurrentUser(null)),
  });
  auth.GoogleAuthProvider = class GoogleAuthProvider {};

  // Firestore. Documents live in one map, by path.
  const applyChanges = (data, changes) => {
    const result = { ...data };
    Object.entries(changes).forEach(([key, value]) => {
      if (value === SERVER_TIME) result[key] = timestamp(tick());
      else if (value?.union) result[key] = [...new Set([...(result[key] || []), value.union])];
      else if (value?.remove) result[key] = (result[key] || []).filter((item) => item !== value.remove);
      else result[key] = value;
    });
    return result;
  };
  const notify = () => listeners.forEach((listener) => setTimeout(() => listener.run()));

  const docReference = (path) => ({
    id: path.split('/').pop(),
    path,
    collection: (name) => collection(`${path}/${name}`),
    get: () => later(() => ({ id: path.split('/').pop(), exists: documents.has(path), data: () => documents.get(path) })),
    update: (changes) => later(() => {
      failIfAsked('write');
      if (!documents.has(path)) fail('not-found');
      documents.set(path, applyChanges(documents.get(path), changes));
      notify();
    }),
    delete: () => later(() => {
      failIfAsked('write');
      documents.delete(path);
      notify();
    }),
  });

  const createQuery = (path, filters, order) => {
    const read = () => {
      const docs = [...documents.entries()]
        .filter(([key]) => key.startsWith(`${path}/`) && !key.slice(path.length + 1).includes('/'))
        .filter(([, data]) => filters.every(([field, value]) => data[field] === value))
        .map(([key, data]) => ({ id: key.split('/').pop(), ref: docReference(key), data: () => data }));
      if (order) docs.sort((a, b) => a.data()[order].toMillis() - b.data()[order].toMillis());
      return { docs };
    };
    // Same limits as firestore.rules: no session, no data, and nobody lists every post.
    const checkAccess = () => {
      if (!currentUser?.emailVerified) fail('permission-denied');
      if (path !== 'posts') return;
      const isAllowed = filters.some(([field, value]) => (field === 'privacy' && value === 'public')
        || (field === 'id' && value === currentUser.uid));
      if (!isAllowed) fail('permission-denied');
    };
    return {
      where: (field, operator, value) => createQuery(path, [...filters, [field, value]], order),
      orderBy: (field) => createQuery(path, filters, field),
      get: () => later(() => {
        checkAccess();
        return read();
      }),
      onSnapshot: (onNext, onError) => {
        const listener = {
          path,
          run: () => {
            if (!listeners.has(listener)) return;
            try {
              failIfAsked('read');
              checkAccess();
            } catch (error) {
              listeners.delete(listener);
              onError?.(error);
              return;
            }
            onNext(read());
          },
        };
        listeners.add(listener);
        setTimeout(listener.run);
        return () => listeners.delete(listener);
      },
    };
  };

  const collection = (path) => ({
    ...createQuery(path, [], null),
    doc: (id) => docReference(`${path}/${id}`),
    add: (data) => later(() => {
      failIfAsked('write');
      const id = `doc-${nextId}`;
      nextId += 1;
      documents.set(`${path}/${id}`, applyChanges({}, data));
      notify();
      return docReference(`${path}/${id}`);
    }),
  });

  const firestore = () => ({
    collection,
    batch: () => {
      const operations = [];
      return {
        update: (reference, changes) => operations.push(() => reference.update(changes)),
        delete: (reference) => operations.push(() => reference.delete()),
        commit: async () => {
          await Promise.all(operations.map((operation) => operation()));
        },
      };
    },
  });
  firestore.FieldValue = {
    serverTimestamp: () => SERVER_TIME,
    arrayUnion: (value) => ({ union: value }),
    arrayRemove: (value) => ({ remove: value }),
  };

  // Storage
  const storage = () => ({
    ref: () => ({
      child: (path) => ({
        put: (file, metadata) => later(() => {
          failIfAsked('upload');
          const url = createUrl(path, file);
          files.set(url, { file, metadata });
          return { ref: { getDownloadURL: async () => url } };
        }),
      }),
    }),
    refFromURL: (url) => ({
      delete: () => later(() => {
        if (!files.delete(url)) fail('storage/object-not-found');
      }),
    }),
  });

  return {
    sdk: { auth, firestore, storage },
    createAccount,
    setCurrentUser,
    addDocument: (path, data) => documents.set(path, data),
    timestamp,
    documents,
    files,
    sentEmails,
    listeners,
    failNext: (operation) => failures.add(operation),
    get currentUser() { return currentUser; },
  };
};
