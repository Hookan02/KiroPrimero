/*
 * Capa de datos. Hoy guarda en localStorage (memoria del navegador).
 * En la fase del backend solo habrá que cambiar este archivo para llamar a la API Java;
 * el resto de la aplicación seguirá igual.
 */
IT.store = {
  PREFIX: 'irontrack.',
  get(key, fallback) {
    try {
      const v = localStorage.getItem(this.PREFIX + key);
      return v == null ? fallback : JSON.parse(v);
    } catch (e) { return fallback; }
  },
  set(key, value) {
    try {
      localStorage.setItem(this.PREFIX + key, JSON.stringify(value));
      return true;
    } catch (e) {
      if (IT.toast) IT.toast('No hay espacio suficiente para guardar. Prueba a borrar fotos antiguas.', 'error');
      return false;
    }
  },
  remove(key) { try { localStorage.removeItem(this.PREFIX + key); } catch (e) { /* nada */ } },
  clearAll() {
    try {
      Object.keys(localStorage).filter(k => k.indexOf(this.PREFIX) === 0).forEach(k => localStorage.removeItem(k));
    } catch (e) { /* nada */ }
  }
};

// Colección genérica: all / get / add / update / remove / replaceAll
IT.collection = function (name) {
  return {
    all() { return IT.store.get(name, []); },
    get(id) { return this.all().find(x => x.id === id) || null; },
    add(item) {
      item.id = item.id || IT.uid();
      const list = this.all(); list.push(item);
      return IT.store.set(name, list) ? item : null;
    },
    update(id, patch) {
      const list = this.all().map(x => x.id === id ? Object.assign({}, x, patch) : x);
      return IT.store.set(name, list);
    },
    remove(id) { return IT.store.set(name, this.all().filter(x => x.id !== id)); },
    replaceAll(list) { return IT.store.set(name, list); }
  };
};

IT.db = {
  workouts: IT.collection('workouts'),
  routines: IT.collection('routines'),
  body: IT.collection('body')
};

IT.GOALS = ['Ganar masa muscular', 'Perder grasa', 'Mejorar fuerza', 'Salud y mantenimiento'];

IT.settings = {
  defaults: { name: '', goal: IT.GOALS[0], targetWeight: null, weeklyGoal: 4 },
  get() { return Object.assign({}, this.defaults, IT.store.get('settings', {})); },
  set(patch) { return IT.store.set('settings', Object.assign(this.get(), patch)); }
};
