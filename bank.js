// প্রশ্ন ফোন/পিসিতে (IndexedDB) জমা রাখা; পরে শুধু নতুন, বদলানো ও মোছা প্রশ্ন আনা হয়
export function makeBank(F, db, key) {
  const KEY = "bank-" + key, EVERY = 10 * 60 * 1000;
  let data = null, checked = 0, chain = Promise.resolve();

  const open = () => new Promise((ok, no) => {
    const r = indexedDB.open("porar-tebil", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("kv");
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
  const idb = async (mode, run) => {
    const d = await open();
    return new Promise((ok, no) => {
      const t = d.transaction("kv", mode), req = run(t.objectStore("kv"));
      t.oncomplete = () => { d.close(); ok(req.result); };
      t.onabort = t.onerror = () => { d.close(); no(t.error); };
    });
  };
  const save = () => idb("readwrite", s => s.put(data, KEY)).catch(e => console.warn(e));
  async function ready() {
    if (data) return;
    try { data = await idb("readonly", s => s.get(KEY)); } catch (e) { console.warn(e); }
    data = data || { marks: {}, sets: {} };
  }

  const clean = d => { const { at, ...q } = d.data(); return { id: d.id, ...q }; };
  // পুরো সূক্ষ্মতায় সময় রাখা, নইলে শেষ ব্যাচটা বারবার নামবে
  const stamp = d => [d.data().at?.seconds || 0, d.data().at?.nanoseconds || 0];
  const later = (a, b) => (a[0] - b[0] || a[1] - b[1]) > 0 ? a : b;
  const drop = id => Object.values(data.sets).forEach(set => delete set[id]);

  // name: "questions" বা "deleted"; শেষবারের পর যা বদলেছে
  async function changes(name, apply) {
    const col = F.collection(db, name), last = data.marks[name];
    if (last === undefined) { // প্রথমবার: শুধু সর্বশেষ সময়টা জেনে রাখা
      const s = await F.getDocs(F.query(col, F.orderBy("at", "desc"), F.limit(1)));
      data.marks[name] = s.docs.length ? stamp(s.docs[0]) : [0, 0];
      return;
    }
    const s = await F.getDocs(F.query(col, F.where("at", ">", new F.Timestamp(...last))));
    s.docs.forEach(d => { apply(d); data.marks[name] = later(stamp(d), data.marks[name]); });
  }

  async function sync(force) {
    if (!force && Date.now() - checked < EVERY) return;
    try {
      await changes("questions", d => {
        const q = clean(d);
        drop(q.id);
        const set = data.sets[q.subject] || data.sets["*"];
        if (set) set[q.id] = q;
        if (data.sets["*"]) data.sets["*"][q.id] = q;
      });
      await changes("deleted", d => drop(d.id));
      checked = Date.now();
    } catch (e) {
      console.warn(e); // নেট বা সীমার সমস্যা হলে জমা প্রশ্ন দিয়েই চলবে
    }
    await save();
  }

  // subject না দিলে পুরো প্রশ্নব্যাঙ্ক
  async function load(subject, force) {
    await ready();
    await sync(force);
    const name = subject || "*";
    if (!data.sets[name]) {
      const col = F.collection(db, "questions");
      const s = await F.getDocs(subject ? F.query(col, F.where("subject", "==", subject)) : col);
      data.sets[name] = Object.fromEntries(s.docs.map(d => [d.id, clean(d)]));
      await save();
    }
    return Object.values(data.sets[name]);
  }

  return {
    // একটার পর একটা চলে, যাতে একই প্রশ্ন দুবার না নামে
    get: (subject, force) => (chain = chain.catch(() => {}).then(() => load(subject, force))),
    find: id => {
      for (const set of Object.values(data?.sets || {})) if (set[id]) return set[id];
    }
  };
}
