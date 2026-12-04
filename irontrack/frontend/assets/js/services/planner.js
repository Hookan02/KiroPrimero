/*
 * Generador de planes de entrenamiento (por reglas, sin IA).
 * Entradas: objetivo, nivel, días por semana, equipamiento, tiempo por sesión y músculos prioritarios.
 * Salida: una rutina con días, ejercicios, series, repeticiones y descansos, más una guía de texto.
 */
IT.planner = (function () {
  const LEVELS = ['principiante', 'intermedio', 'avanzado'];

  // Cómo se entrena según el objetivo. "comp" = ejercicios principales, "acc" = complementarios.
  // sets: [principiante, intermedio, avanzado]
  const GOALS = {
    masa: {
      label: 'Ganar masa muscular', short: 'Masa muscular',
      desc: 'Más volumen y progresión de peso para que el músculo crezca.',
      comp: { sets: [3, 4, 4], reps: [6, 10], rest: 120 }, acc: { sets: [3, 3, 4], reps: [10, 15], rest: 75 },
      tip: 'Para ganar masa necesitas comer un poco por encima de lo que gastas y consumir suficiente proteína (como referencia habitual, 1,6-2,2 g por kg de peso al día).'
    },
    definicion: {
      label: 'Definición (perder grasa)', short: 'Definición',
      desc: 'Mantener el músculo mientras bajas grasa, con descansos cortos.',
      comp: { sets: [3, 3, 4], reps: [8, 12], rest: 75 }, acc: { sets: [3, 3, 3], reps: [12, 15], rest: 45 },
      tip: 'Para definir, mantén el peso en los ejercicios básicos y combina el entrenamiento con un pequeño déficit de calorías y buena proteína. Añade 2-3 sesiones de cardio suave de 20-30 minutos (caminar rápido, bici) en tus días libres.'
    },
    fuerza: {
      label: 'Ganar fuerza', short: 'Fuerza',
      desc: 'Pocas repeticiones con peso alto en los ejercicios básicos.',
      comp: { sets: [3, 4, 5], reps: [3, 6], rest: 180 }, acc: { sets: [2, 3, 3], reps: [8, 10], rest: 90 },
      tip: 'Para fuerza, prioriza la técnica y descansa 2-3 minutos entre series de los ejercicios principales. Sube el peso de forma gradual y no entrenes al fallo en cada serie.'
    },
    salud: {
      label: 'Salud y mantenimiento', short: 'Salud general',
      desc: 'Cuerpo completo, sin exigir demasiado, para crear el hábito.',
      comp: { sets: [2, 3, 3], reps: [8, 12], rest: 75 }, acc: { sets: [2, 2, 3], reps: [10, 12], rest: 60 },
      tip: 'Para salud general, la constancia importa más que la intensidad. Añade caminar a diario y cuida la técnica en cada repetición.'
    }
  };

  // Ejercicios por patrón y equipamiento, ordenados de más a menos recomendable.
  // Sufijo _c = ejercicio principal (compuesto); el resto son complementarios.
  const POOLS = {
    pecho_c: { gym: ['press-de-banca', 'press-inclinado-con-mancuernas', 'fondos-en-paralelas'], casa: ['flexiones', 'aperturas-con-mancuernas'] },
    pecho_a: { gym: ['aperturas-con-mancuernas', 'cruce-de-poleas', 'press-inclinado-con-mancuernas'], casa: ['aperturas-con-mancuernas', 'flexiones'] },
    espalda_c: { gym: ['remo-con-barra', 'jalon-al-pecho', 'dominadas', 'remo-con-mancuerna'], casa: ['remo-con-mancuerna', 'superman'] },
    espalda_a: { gym: ['remo-con-mancuerna', 'jalon-al-pecho', 'remo-con-barra'], casa: ['remo-con-mancuerna', 'superman'] },
    hombros_c: { gym: ['press-militar', 'press-arnold'], casa: ['press-de-hombros-con-mancuernas', 'press-arnold'] },
    hombros_a: { gym: ['elevaciones-laterales', 'pajaros', 'face-pull'], casa: ['elevaciones-laterales', 'pajaros'] },
    hombros_p: { gym: ['pajaros', 'face-pull'], casa: ['pajaros', 'elevaciones-laterales'] },
    biceps: { gym: ['curl-con-barra', 'curl-inclinado', 'curl-martillo', 'curl-predicador', 'curl-en-polea'], casa: ['curl-con-mancuernas', 'curl-martillo', 'curl-inclinado'] },
    triceps: { gym: ['extension-en-polea', 'press-frances', 'fondos-en-banco', 'patada-de-triceps', 'press-cerrado'], casa: ['extension-de-triceps-con-mancuerna', 'fondos-en-banco', 'patada-de-triceps'] },
    piernas_c: { gym: ['sentadilla', 'prensa-de-piernas', 'zancadas', 'subida-al-banco'], casa: ['sentadilla-goblet', 'zancadas', 'subida-al-banco', 'sentadilla-bulgara'] },
    piernas_a: { gym: ['peso-muerto-rumano', 'curl-femoral', 'peso-muerto-a-una-pierna'], casa: ['peso-muerto-rumano', 'peso-muerto-a-una-pierna'] },
    cuads: { gym: ['extension-de-cuadriceps', 'prensa-de-piernas', 'zancadas'], casa: ['subida-al-banco', 'zancadas', 'sentadilla-goblet', 'sentadilla-bulgara'] },
    gluteos: { gym: ['hip-thrust', 'sentadilla-sumo-con-mancuerna', 'patada-de-gluteo-en-polea', 'puente-de-gluteo-con-barra', 'abduccion-en-maquina', 'sentadilla-bulgara'], casa: ['puente-de-gluteo', 'sentadilla-sumo-con-mancuerna', 'patada-de-gluteo-en-cuadrupedia', 'puente-de-gluteo-a-una-pierna', 'sentadilla-bulgara'] },
    gemelos: { gym: ['elevacion-de-gemelos'], casa: ['elevacion-de-gemelos'] },
    abdomen: { gym: ['crunch-en-polea', 'plancha', 'elevacion-de-piernas', 'giro-ruso', 'rueda-abdominal'], casa: ['plancha', 'crunch-abdominal', 'giro-ruso'] }
  };

  // Ejercicios más exigentes: se evitan en el nivel principiante si hay alternativas
  const HARD = ['dominadas', 'fondos-en-paralelas', 'sentadilla-bulgara', 'rueda-abdominal', 'elevacion-de-piernas', 'press-arnold', 'peso-muerto', 'peso-muerto-a-una-pierna'];

  // Músculo prioritario -> patrones que lo trabajan y el patrón que se añade si falta frecuencia
  const FOCUS = {
    'Pecho': { keys: ['pecho_c', 'pecho_a'], add: 'pecho_a' },
    'Espalda': { keys: ['espalda_c', 'espalda_a'], add: 'espalda_a' },
    'Hombros': { keys: ['hombros_c', 'hombros_a', 'hombros_p'], add: 'hombros_a' },
    'Bíceps': { keys: ['biceps'], add: 'biceps' },
    'Tríceps': { keys: ['triceps'], add: 'triceps' },
    'Piernas': { keys: ['piernas_c', 'piernas_a', 'cuads', 'gemelos'], add: 'cuads' },
    'Glúteos': { keys: ['gluteos'], add: 'gluteos' },
    'Abdomen': { keys: ['abdomen'], add: 'abdomen' }
  };

  // Plantillas de día (lista de patrones)
  const DAY = {
    fullA: { name: 'Cuerpo completo A', slots: ['piernas_c', 'pecho_c', 'espalda_c', 'hombros_a', 'abdomen'] },
    fullB: { name: 'Cuerpo completo B', slots: ['piernas_a', 'espalda_c', 'hombros_c', 'biceps', 'triceps'] },
    fullC: { name: 'Cuerpo completo C', slots: ['piernas_c', 'pecho_a', 'espalda_a', 'gluteos', 'abdomen'] },
    upperA: { name: 'Torso A', slots: ['pecho_c', 'espalda_c', 'hombros_c', 'biceps', 'triceps'] },
    upperB: { name: 'Torso B', slots: ['espalda_c', 'pecho_c', 'hombros_a', 'triceps', 'biceps'] },
    lowerA: { name: 'Pierna A', slots: ['piernas_c', 'piernas_a', 'gluteos', 'gemelos', 'abdomen'] },
    lowerB: { name: 'Pierna B', slots: ['gluteos', 'piernas_c', 'piernas_a', 'cuads', 'abdomen'] },
    push: { name: 'Empuje', slots: ['pecho_c', 'hombros_c', 'pecho_a', 'hombros_a', 'triceps', 'triceps'] },
    pull: { name: 'Tirón', slots: ['espalda_c', 'espalda_c', 'espalda_a', 'hombros_p', 'biceps', 'biceps'] },
    legs: { name: 'Pierna', slots: ['piernas_c', 'piernas_a', 'gluteos', 'cuads', 'gemelos', 'abdomen'] }
  };

  // Estructura semanal según los días disponibles: [plantilla, variante]
  const WEEK = {
    2: [['fullA', 0], ['fullB', 1]],
    3: [['fullA', 0], ['fullB', 1], ['fullC', 2]],
    4: [['upperA', 0], ['lowerA', 0], ['upperB', 1], ['lowerB', 1]],
    5: [['push', 0], ['pull', 0], ['legs', 0], ['upperB', 1], ['lowerB', 1]],
    6: [['push', 0], ['pull', 0], ['legs', 0], ['push', 1], ['pull', 1], ['legs', 1]]
  };

  function pick(key, v, equip, level, used, counts) {
    let pool = POOLS[key][equip];
    if (level === 'principiante') {
      const easy = pool.filter(id => HARD.indexOf(id) === -1);
      if (easy.length) pool = easy;
    }
    const start = v + (counts[key] || 0);
    for (let i = 0; i < pool.length; i++) {
      const id = pool[(start + i) % pool.length];
      if (!used.has(id)) { used.add(id); counts[key] = (counts[key] || 0) + 1; return id; }
    }
    return null;
  }

  const isComp = key => /_c$/.test(key);
  const mid = r => Math.round((r[0] + r[1]) / 2);

  function build(o) {
    const lvl = Math.max(0, LEVELS.indexOf(o.level));
    const focus = (o.focus || []).filter(m => FOCUS[m]);
    let maxEx = { 45: 5, 60: 6, 90: 8 }[o.minutes] || 6;
    if (o.level === 'principiante') maxEx = Math.min(maxEx, 5);
    const freqTarget = o.days >= 5 ? 3 : 2;

    // 1) Estructura base
    const week = WEEK[o.days].map(pair => {
      const id = pair[0], v = pair[1], t = DAY[id];
      const used = new Set(), counts = {}, items = [];
      t.slots.forEach(key => {
        const exId = pick(key, v, o.equip, o.level, used, counts);
        if (exId) items.push({ key: key, exId: exId });
      });
      const rep = ['push', 'pull', 'legs'].indexOf(id) !== -1 && v > 0;
      return { v: v, name: t.name + (rep ? ' B' : ''), items: items };
    });

    // 2) Prioridad: más frecuencia, una serie extra y primero en la sesión
    focus.forEach(m => {
      const f = FOCUS[m];
      const has = d => d.items.some(it => f.keys.indexOf(it.key) !== -1);
      let count = week.filter(has).length;
      week.filter(d => !has(d)).sort((a, b) => a.items.length - b.items.length).forEach(d => {
        if (count >= freqTarget) return;
        const used = new Set(d.items.map(i => i.exId));
        const id = pick(f.add, d.v + 1, o.equip, o.level, used, {});
        if (id) { d.items.push({ key: f.add, exId: id }); count++; }
      });
      week.forEach(d => d.items.forEach(it => { if (f.keys.indexOf(it.key) !== -1) it.priority = true; }));
    });

    // 3) Ajustar al tiempo disponible (se recortan primero los complementarios no prioritarios del final)
    const limit = maxEx + (focus.length ? 1 : 0);
    week.forEach(d => {
      while (d.items.length > limit) {
        let idx = -1;
        for (let i = d.items.length - 1; i >= 0; i--) { if (!d.items[i].priority && !isComp(d.items[i].key)) { idx = i; break; } }
        if (idx === -1) for (let i = d.items.length - 1; i >= 0; i--) { if (!d.items[i].priority) { idx = i; break; } }
        if (idx === -1) break;
        d.items.splice(idx, 1);
      }
      // Orden: lo prioritario primero (en fuerza solo si es un ejercicio principal)
      d.items.sort((a, b) => {
        const pa = a.priority && (o.goal !== 'fuerza' || isComp(a.key)) ? 1 : 0;
        const pb = b.priority && (o.goal !== 'fuerza' || isComp(b.key)) ? 1 : 0;
        return pb - pa;
      });
    });

    // 4) Series, repeticiones y descansos
    const g = GOALS[o.goal];
    const days = week.map((d, i) => ({
      name: 'Día ' + (i + 1) + ' · ' + d.name,
      items: d.items.map(it => {
        const p = isComp(it.key) ? g.comp : g.acc;
        let range = p.reps.slice(), rest = p.rest;
        const sets = p.sets[lvl] + (it.priority ? 1 : 0);
        if (it.key === 'abdomen' || it.key === 'gemelos') { range = [12, 20]; rest = Math.min(rest, 60); }
        let reps = mid(range), text = range[0] + '-' + range[1];
        if (it.exId === 'plancha') { reps = 30; text = '30-45 s'; }
        return { exId: it.exId, sets: Math.min(sets, 6), reps: reps, rest: rest, range: text, priority: !!it.priority };
      })
    }));

    return { days: days, guide: guide(o, g, focus, freqTarget) };
  }

  function guide(o, g, focus, freqTarget) {
    const lines = [];
    lines.push('Plan de ' + o.days + ' días por semana para ' + g.label.toLowerCase() + ' (nivel ' + o.level + ', ' + (o.equip === 'gym' ? 'gimnasio' : 'en casa') + ', unos ' + o.minutes + ' minutos por sesión).');
    if (o.weight && (o.target || o.keep)) {
      const diff = o.keep ? 0 : Math.round((o.target - o.weight) * 10) / 10;
      let t;
      if (diff === 0) {
        t = 'Punto de partida: ' + IT.fmtNum(o.weight) + ' kg. Objetivo: mantener tu peso actual. Para mantenerlo, come aproximadamente lo que gastas y pésate una vez por semana, en las mismas condiciones.';
      } else {
        t = 'Punto de partida: ' + IT.fmtNum(o.weight) + ' kg. Objetivo: ' + IT.fmtNum(o.target) + ' kg (' + (diff > 0 ? '+' : '') + IT.fmtNum(diff) + ' kg).';
        if (o.goal === 'masa' && diff > 0) t += ' Como referencia, un ritmo prudente de ganancia suele ser de 0,25 a 1 kg al mes: más rápido al principio y más lento con los años de entrenamiento.';
        if (o.goal === 'definicion' && diff < 0) t += ' Como referencia, un ritmo prudente de pérdida es de entre el 0,5% y el 1% de tu peso corporal por semana.';
      }
      t += ' Registra tu peso en Progreso para ver cómo evoluciona.';
      lines.push(t);
    }
    if (focus.length) lines.push('Prioridad: ' + focus.join(' y ') + '. Se entrena al menos ' + freqTarget + ' veces por semana, con una serie extra por ejercicio y al principio de la sesión, cuando tienes más energía.');
    lines.push('Calentamiento: 5-10 minutos de movilidad o cardio suave y 1-2 series ligeras del primer ejercicio.');
    lines.push(g.tip);
    lines.push('Progresión: cuando completes todas las series con el máximo de repeticiones y buena técnica, sube el peso entre un 2% y un 5%, o añade 1-2 repeticiones.');
    lines.push('Descanso entre series: unos ' + IT.fmtNum(g.comp.rest / 60) + ' minutos en los ejercicios principales y ' + g.acc.rest + ' segundos en los complementarios.');
    lines.push('Cada 5-6 semanas haz una semana de descarga: usa un 10-15% menos de peso o la mitad de las series.');
    lines.push('Duerme 7-9 horas: es cuando el cuerpo se recupera y progresa.');
    lines.push('Aviso de salud: es un plan orientativo y general, pensado para personas sanas. Si estás embarazada o en posparto, o tienes lesiones, dolor, problemas de suelo pélvico, de rodillas o de espalda, o cualquier condición médica, consúltalo con un profesional de la salud antes de empezar. Muchos ejercicios se pueden adaptar. Si algo te duele, para.');
    return lines;
  }

  return { GOALS: GOALS, LEVELS: LEVELS, FOCUS: FOCUS, build: build };
})();
