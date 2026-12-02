/* Biblioteca de ejercicios. Formato: [grupo, nombre, equipamiento, "series x reps", descripción] */
IT.MUSCLES = ['Pecho', 'Espalda', 'Hombros', 'Bíceps', 'Tríceps', 'Piernas', 'Glúteos', 'Abdomen'];

IT.slug = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

(function () {
  const raw = [
    ['Pecho', 'Press de banca', 'Barra y banco', '4x6-10', 'Tumbado en el banco, baja la barra hasta rozar el pecho y empuja hasta extender los brazos. Mantén los pies firmes y los omóplatos juntos.'],
    ['Pecho', 'Press inclinado con mancuernas', 'Mancuernas y banco inclinado', '3x8-12', 'Banco a 30-45 grados. Empuja las mancuernas hacia arriba sin chocarlas y baja con control. Trabaja la parte superior del pecho.'],
    ['Pecho', 'Aperturas con mancuernas', 'Mancuernas y banco', '3x10-15', 'Con los codos ligeramente flexionados, abre los brazos hasta notar estiramiento en el pecho y vuelve juntando las mancuernas.'],
    ['Pecho', 'Fondos en paralelas', 'Paralelas', '3x8-12', 'Baja inclinando el torso hacia delante hasta que los codos formen 90 grados y empuja. Añade lastre cuando domines el peso corporal.'],
    ['Pecho', 'Cruce de poleas', 'Poleas', '3x12-15', 'De pie entre las poleas, une las manos por delante del pecho con los codos semiflexionados. Aprieta al final del movimiento.'],

    ['Espalda', 'Dominadas', 'Barra de dominadas', '4x6-10', 'Cuélgate con agarre algo más ancho que los hombros y sube hasta pasar la barbilla. Baja controlando el movimiento.'],
    ['Espalda', 'Remo con barra', 'Barra', '4x6-10', 'Torso inclinado a unos 45 grados y espalda recta. Lleva la barra hacia el abdomen y baja sin balancear el cuerpo.'],
    ['Espalda', 'Jalón al pecho', 'Polea alta', '3x8-12', 'Sentado, tira de la barra hacia la parte alta del pecho llevando los codos hacia abajo y atrás.'],
    ['Espalda', 'Remo con mancuerna', 'Mancuerna y banco', '3x8-12', 'Apoya una mano y rodilla en el banco. Lleva la mancuerna hacia la cadera manteniendo el tronco estable.'],
    ['Espalda', 'Peso muerto', 'Barra y discos', '3x5', 'Levanta la barra del suelo extendiendo caderas y rodillas a la vez, con la espalda neutra y la barra pegada al cuerpo.'],

    ['Hombros', 'Press militar', 'Barra', '4x6-10', 'De pie, empuja la barra desde las clavículas hasta encima de la cabeza. Aprieta el abdomen y los glúteos para no arquear la espalda.'],
    ['Hombros', 'Elevaciones laterales', 'Mancuernas', '4x12-15', 'Eleva las mancuernas hacia los lados hasta la altura de los hombros con los codos ligeramente flexionados.'],
    ['Hombros', 'Pájaros', 'Mancuernas', '3x12-15', 'Inclinado hacia delante, abre los brazos hacia los lados para trabajar la parte posterior del hombro.'],
    ['Hombros', 'Press Arnold', 'Mancuernas', '3x8-12', 'Empieza con las palmas hacia ti y gira las muñecas mientras empujas hacia arriba. Trabaja todo el deltoides.'],
    ['Hombros', 'Face pull', 'Polea con cuerda', '3x12-15', 'Tira de la cuerda hacia la cara separando las manos al final. Mejora la postura y la salud del hombro.'],

    ['Bíceps', 'Curl con barra', 'Barra recta o EZ', '3x8-12', 'De pie, flexiona los codos llevando la barra hacia los hombros sin balancear el torso.'],
    ['Bíceps', 'Curl martillo', 'Mancuernas', '3x10-12', 'Agarre neutro (palmas enfrentadas). Trabaja el braquial y el antebrazo además del bíceps.'],
    ['Bíceps', 'Curl inclinado', 'Mancuernas y banco inclinado', '3x10-12', 'Sentado en banco inclinado, deja caer los brazos y flexiona. El estiramiento extra aumenta el trabajo del bíceps.'],
    ['Bíceps', 'Curl predicador', 'Banco Scott y barra EZ', '3x8-12', 'Con los brazos apoyados en el banco, flexiona sin despegar los codos. Evita el impulso.'],
    ['Bíceps', 'Curl en polea', 'Polea baja', '3x12-15', 'Tensión constante durante todo el recorrido. Ideal para terminar la sesión de brazos.'],

    ['Tríceps', 'Press francés', 'Barra EZ y banco', '3x8-12', 'Tumbado, baja la barra hacia la frente flexionando solo los codos y extiende de nuevo.'],
    ['Tríceps', 'Extensión en polea', 'Polea alta y cuerda o barra', '3x10-15', 'Con los codos pegados al cuerpo, empuja hacia abajo hasta extender del todo los brazos.'],
    ['Tríceps', 'Fondos en banco', 'Banco', '3x10-15', 'Con las manos en el borde del banco, baja flexionando los codos hacia atrás y empuja para subir.'],
    ['Tríceps', 'Patada de tríceps', 'Mancuerna', '3x12-15', 'Tronco inclinado y codo fijo a la altura del torso. Extiende el antebrazo hacia atrás.'],
    ['Tríceps', 'Press cerrado', 'Barra y banco', '3x6-10', 'Press de banca con agarre a la anchura de los hombros y codos cerca del cuerpo. Muy buen constructor de fuerza.'],

    ['Piernas', 'Sentadilla', 'Barra y rack', '4x5-8', 'Barra sobre la espalda alta. Baja con la espalda recta hasta que los muslos queden paralelos al suelo y sube empujando con todo el pie.'],
    ['Piernas', 'Prensa de piernas', 'Máquina de prensa', '3x10-15', 'Empuja la plataforma sin bloquear las rodillas al final. Controla la bajada.'],
    ['Piernas', 'Peso muerto rumano', 'Barra o mancuernas', '3x8-12', 'Con las rodillas ligeramente flexionadas, lleva la cadera hacia atrás y baja la barra pegada a las piernas. Trabaja femoral y glúteo.'],
    ['Piernas', 'Zancadas', 'Mancuernas', '3x10-12', 'Da un paso largo y baja hasta que ambas rodillas formen 90 grados. Alterna las piernas.'],
    ['Piernas', 'Extensión de cuádriceps', 'Máquina', '3x12-15', 'Extiende las rodillas hasta arriba y aprieta un segundo. Aísla el cuádriceps.'],
    ['Piernas', 'Curl femoral', 'Máquina', '3x10-15', 'Flexiona las rodillas llevando los talones hacia los glúteos de forma controlada.'],
    ['Piernas', 'Elevación de gemelos', 'Máquina o escalón', '4x12-20', 'Sube sobre las puntas de los pies y baja hasta estirar bien el gemelo.'],

    ['Glúteos', 'Hip thrust', 'Barra y banco', '4x8-12', 'Con la espalda alta apoyada en el banco, empuja la cadera hacia arriba y aprieta los glúteos arriba.'],
    ['Glúteos', 'Sentadilla búlgara', 'Mancuernas y banco', '3x8-12', 'Con un pie elevado detrás, baja en vertical con la pierna delantera. Muy exigente para glúteo y cuádriceps.'],
    ['Glúteos', 'Patada de glúteo en polea', 'Polea baja con tobillera', '3x12-15', 'Lleva la pierna hacia atrás sin arquear la zona lumbar y aprieta el glúteo al final.'],
    ['Glúteos', 'Puente de glúteo', 'Esterilla', '3x15-20', 'Tumbado boca arriba, eleva la cadera apretando los glúteos. Buen ejercicio de activación.'],
    ['Glúteos', 'Abducción en máquina', 'Máquina de abducción', '3x15-20', 'Separa las piernas contra la resistencia de forma controlada para trabajar el glúteo medio.'],

    ['Abdomen', 'Plancha', 'Esterilla', '3x30-60s', 'Apoyado en antebrazos y puntas de los pies, mantén el cuerpo recto y el abdomen apretado.'],
    ['Abdomen', 'Crunch en polea', 'Polea alta con cuerda', '3x10-15', 'De rodillas, flexiona el tronco llevando los codos hacia las rodillas. Redondea la espalda de forma controlada.'],
    ['Abdomen', 'Elevación de piernas', 'Barra o banco', '3x10-15', 'Colgado o tumbado, eleva las piernas sin balancear. Trabaja la parte baja del abdomen.'],
    ['Abdomen', 'Rueda abdominal', 'Rueda abdominal', '3x8-12', 'De rodillas, rueda hacia delante manteniendo el abdomen duro y vuelve sin hundir la zona lumbar.'],
    ['Abdomen', 'Giro ruso', 'Disco o mancuerna', '3x16-20', 'Sentado con el tronco inclinado, gira de lado a lado llevando el peso de una cadera a la otra.'],

    // Ejercicios que se pueden hacer en casa (sin máquinas)
    ['Pecho', 'Flexiones', 'Peso corporal', '3x8-15', 'Con las manos algo más abiertas que los hombros y el cuerpo en línea recta, baja el pecho hacia el suelo y empuja para subir. No necesita material.'],
    ['Espalda', 'Superman', 'Esterilla', '3x12-15', 'Tumbado boca abajo, eleva a la vez brazos y piernas del suelo y mantén un segundo. Fortalece la espalda baja y alta sin material.'],
    ['Hombros', 'Press de hombros con mancuernas', 'Mancuernas', '3x8-12', 'Sentado o de pie, empuja las mancuernas desde la altura de los hombros hasta extender los brazos sobre la cabeza.'],
    ['Bíceps', 'Curl con mancuernas', 'Mancuernas', '3x8-12', 'De pie, con una mancuerna en cada mano y las palmas hacia delante, flexiona los codos y sube hasta los hombros sin balancear el cuerpo.'],
    ['Tríceps', 'Extensión de tríceps con mancuerna', 'Una mancuerna', '3x10-15', 'Con una mancuerna en una mano sobre la cabeza, baja detrás de la nuca doblando el codo y extiende para subir. Repite con el otro brazo.'],
    ['Piernas', 'Sentadilla goblet', 'Una mancuerna o pesa rusa', '3x10-15', 'Sujeta una mancuerna contra el pecho y baja en sentadilla con la espalda recta. Muy buena para aprender el patrón de sentadilla.'],
    ['Glúteos', 'Puente de glúteo a una pierna', 'Esterilla', '3x10-15', 'Como el puente de glúteo, pero con una pierna elevada. Empuja con el talón de la otra y aprieta el glúteo arriba.'],
    ['Abdomen', 'Crunch abdominal', 'Esterilla', '3x15-20', 'Tumbado con las rodillas dobladas, eleva los hombros del suelo contrayendo el abdomen y baja despacio sin tirar del cuello.'],

    // Más variedad para glúteos y piernas
    ['Glúteos', 'Sentadilla sumo con mancuerna', 'Una mancuerna', '3x10-15', 'Con los pies bien abiertos y las puntas hacia fuera, sujeta una mancuerna entre las piernas y baja en sentadilla. Trabaja glúteos y la cara interna del muslo.'],
    ['Piernas', 'Subida al banco', 'Mancuernas y banco o escalón', '3x8-12', 'Sube a un banco o escalón empujando con la pierna de arriba, sin impulsarte con la de abajo, y baja con control. Alterna las piernas.'],
    ['Glúteos', 'Patada de glúteo en cuadrupedia', 'Esterilla', '3x12-15', 'A cuatro apoyos, lleva una pierna hacia atrás y arriba apretando el glúteo, y vuelve sin apoyar la rodilla. Repite y cambia de pierna.'],
    ['Piernas', 'Peso muerto a una pierna', 'Mancuerna o pesa rusa', '3x8-12', 'De pie sobre una pierna, inclina el torso hacia delante llevando la otra pierna hacia atrás con la espalda recta, y vuelve a subir. Trabaja femoral, glúteo y equilibrio.'],
    ['Glúteos', 'Puente de glúteo con barra', 'Barra', '3x8-12', 'Tumbado con la barra sobre la cadera (con una almohadilla), empuja con los talones y eleva la cadera hasta alinear el cuerpo. Aprieta los glúteos arriba.']
  ];

  IT.exercises = raw.map(r => {
    const m = /(\d+)\s*x\s*(\d+)/.exec(r[3]);
    return {
      id: IT.slug(r[1]), muscle: r[0], name: r[1], equipment: r[2], rec: r[3].replace('x', ' × '),
      defSets: m ? Number(m[1]) : 3, defReps: m ? Number(m[2]) : 10, desc: r[4]
    };
  });

  // Ordenar por grupo muscular (el orden de IT.MUSCLES) para que la biblioteca salga agrupada
  IT.exercises.sort((a, b) => IT.MUSCLES.indexOf(a.muscle) - IT.MUSCLES.indexOf(b.muscle));

  IT.exById = id => IT.exercises.find(e => e.id === id) || null;
  IT.exByName = name => IT.exById(IT.slug(name));

  // Opciones <option> agrupadas por músculo, para los <select> de ejercicios
  IT.exOptions = selectedId => IT.MUSCLES.map(m =>
    '<optgroup label="' + m + '">' +
    IT.exercises.filter(e => e.muscle === m).map(e =>
      '<option value="' + e.id + '"' + (e.id === selectedId ? ' selected' : '') + '>' + IT.esc(e.name) + '</option>'
    ).join('') + '</optgroup>'
  ).join('');
})();
