const { DatabaseSync } = require('node:sqlite');
const path = require('path');

const DB_PATH = path.join(__dirname, 'cobol_learn.db');
let db;

function getDb() {
  if (!db) {
    db = new DatabaseSync(DB_PATH);
    db.exec('PRAGMA journal_mode = WAL');
    db.exec('PRAGMA foreign_keys = ON');
  }
  return db;
}

function initializeDatabase() {
  const database = getDb();

  database.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      points INTEGER DEFAULT 0,
      current_level INTEGER DEFAULT 1,
      streak INTEGER DEFAULT 0,
      last_activity TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS levels (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      required_points INTEGER NOT NULL DEFAULT 0,
      badge_color TEXT NOT NULL DEFAULT '#4CAF50',
      badge_icon TEXT NOT NULL DEFAULT 'star'
    );

    CREATE TABLE IF NOT EXISTS lessons (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      level_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      lesson_order INTEGER NOT NULL,
      points_reward INTEGER DEFAULT 20,
      FOREIGN KEY (level_id) REFERENCES levels(id)
    );

    CREATE TABLE IF NOT EXISTS exercises (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      lesson_id INTEGER NOT NULL,
      question TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'multiple_choice',
      options TEXT NOT NULL,
      correct_answer TEXT NOT NULL,
      explanation TEXT,
      exercise_order INTEGER NOT NULL,
      points_reward INTEGER DEFAULT 10,
      FOREIGN KEY (lesson_id) REFERENCES lessons(id)
    );

    CREATE TABLE IF NOT EXISTS user_lesson_progress (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      lesson_id INTEGER NOT NULL,
      completed INTEGER DEFAULT 0,
      completed_at TEXT,
      UNIQUE(user_id, lesson_id),
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (lesson_id) REFERENCES lessons(id)
    );

    CREATE TABLE IF NOT EXISTS user_exercise_answers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      exercise_id INTEGER NOT NULL,
      user_answer TEXT NOT NULL,
      is_correct INTEGER NOT NULL,
      answered_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (exercise_id) REFERENCES exercises(id)
    );
  `);

  const levelCount = database.prepare('SELECT COUNT(*) as count FROM levels').get();
  if (levelCount.count === 0) {
    seedData(database);
    console.log('Datos iniciales de COBOL insertados.');
  }

  console.log('Base de datos inicializada en:', DB_PATH);
  return database;
}

function seedData(db) {
  const insertLevel = db.prepare(
    'INSERT INTO levels (name, description, required_points, badge_color, badge_icon) VALUES (?, ?, ?, ?, ?)'
  );
  const insertLesson = db.prepare(
    'INSERT INTO lessons (level_id, title, content, lesson_order, points_reward) VALUES (?, ?, ?, ?, ?)'
  );
  const insertExercise = db.prepare(
    'INSERT INTO exercises (lesson_id, question, options, correct_answer, explanation, exercise_order, points_reward) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );

  db.exec('BEGIN');
  try {
    // ─── NIVELES ───────────────────────────────────────────────────────────────
    insertLevel.run('Principiante', 'Fundamentos e historia de COBOL', 0, '#22c55e', 'seedling');
    insertLevel.run('Básico', 'Variables, tipos de datos y sentencias base', 80, '#3b82f6', 'book');
    insertLevel.run('Intermedio', 'Control de flujo y operaciones', 220, '#f59e0b', 'bolt');
    insertLevel.run('Avanzado', 'Archivos, tablas y cadenas', 400, '#8b5cf6', 'fire');
    insertLevel.run('Experto', 'Subprogramas, SQL y COBOL moderno', 600, '#ef4444', 'crown');

    // ─── NIVEL 1: PRINCIPIANTE ─────────────────────────────────────────────────

    // Lección 1
    const l1id = insertLesson.run(
      1,
      '¿Qué es COBOL?',
      `<h2>Introducción a COBOL</h2>
<p><strong>COBOL</strong> (Common Business Oriented Language) es uno de los lenguajes de programación más antiguos y más utilizados del mundo. Fue creado en <strong>1959</strong> con el objetivo de estandarizar la programación de aplicaciones de negocios.</p>

<div class="info-box">
  <span class="info-icon">💡</span>
  <strong>Dato Histórico:</strong> COBOL fue diseñado bajo la supervisión de <strong>Grace Murray Hopper</strong>, pionera de la informática y oficial de la Armada de los EE.UU., conocida como "la madre de COBOL".
</div>

<h3>¿Por qué COBOL sigue siendo relevante?</h3>
<ul>
  <li>Existen más de <strong>800 mil millones</strong> de líneas de código COBOL en producción</li>
  <li>Procesa aproximadamente <strong>3 billones de dólares</strong> en transacciones financieras diarias</li>
  <li>El 95% de los cajeros automáticos (ATM) del mundo ejecutan COBOL</li>
  <li>Más del 80% de las transacciones comerciales presenciales dependen de COBOL</li>
</ul>

<h3>¿Dónde se usa COBOL?</h3>
<ul>
  <li>🏦 Bancos y sistemas financieros (Visa, Mastercard, bancos centrales)</li>
  <li>🏥 Sistemas hospitalarios y de salud</li>
  <li>🏛️ Gobiernos (impuestos, seguridad social, nómina pública)</li>
  <li>✈️ Sistemas de reservas de aerolíneas</li>
  <li>🛡️ Compañías de seguros</li>
</ul>

<div class="warning-box">
  <span class="info-icon">⚠️</span>
  <strong>Oportunidad Laboral:</strong> Debido a la jubilación masiva de programadores COBOL, hay una <strong>escasez crítica</strong> de desarrolladores. El salario promedio supera los $80,000 USD anuales.
</div>`,
      1, 20
    ).lastInsertRowid;

    insertExercise.run(l1id, '¿Qué significa el acrónimo COBOL?',
      JSON.stringify(['Common Object Business Oriented Language', 'Common Business Oriented Language', 'Computer Business Operations Language', 'Common Basic Operations Language']),
      'Common Business Oriented Language',
      'COBOL significa "Common Business Oriented Language" (Lenguaje Común Orientado a Negocios), reflejando su propósito de ser un lenguaje estándar para aplicaciones empresariales.',
      1, 10);
    insertExercise.run(l1id, '¿En qué año fue creado COBOL?',
      JSON.stringify(['1950', '1959', '1965', '1970']),
      '1959',
      'COBOL fue creado en 1959 por el comité CODASYL, financiado por el Departamento de Defensa de los Estados Unidos.',
      2, 10);
    insertExercise.run(l1id, '¿Quién es conocida como la "madre de COBOL"?',
      JSON.stringify(['Ada Lovelace', 'Margaret Hamilton', 'Grace Hopper', 'Hedy Lamarr']),
      'Grace Hopper',
      'Grace Murray Hopper fue la principal fuerza impulsora detrás del desarrollo de COBOL. También creó el primer compilador de la historia (A-0 en 1952).',
      3, 10);

    // Lección 2
    const l2id = insertLesson.run(
      1,
      'Estructura de un Programa COBOL',
      `<h2>Las 4 Divisiones de COBOL</h2>
<p>Todo programa COBOL se organiza en <strong>cuatro divisiones principales</strong>, cada una con un propósito específico. Esta estructura rígida hace que el código sea muy legible y autodocumentado.</p>

<div class="code-block">
IDENTIFICATION DIVISION.
    PROGRAM-ID. MI-PROGRAMA.
    AUTHOR. TU-NOMBRE.

ENVIRONMENT DIVISION.
    CONFIGURATION SECTION.
        SOURCE-COMPUTER. IBM-PC.

DATA DIVISION.
    WORKING-STORAGE SECTION.
        77 WS-NOMBRE PIC X(30).

PROCEDURE DIVISION.
    DISPLAY "Hola Mundo"
    STOP RUN.
</div>

<h3>1. IDENTIFICATION DIVISION</h3>
<p>Es la primera y obligatoria. Identifica el programa con metadatos:</p>
<ul>
  <li><code>PROGRAM-ID</code>: Nombre único del programa (obligatorio)</li>
  <li><code>AUTHOR</code>: Nombre del autor</li>
  <li><code>DATE-WRITTEN</code>: Fecha de creación</li>
</ul>

<h3>2. ENVIRONMENT DIVISION</h3>
<p>Describe el entorno de hardware y archivos externos:</p>
<ul>
  <li><code>CONFIGURATION SECTION</code>: Define el computador origen/destino</li>
  <li><code>INPUT-OUTPUT SECTION</code>: Asocia archivos lógicos con físicos</li>
</ul>

<h3>3. DATA DIVISION</h3>
<p>Declara todas las variables y estructuras de datos:</p>
<ul>
  <li><code>FILE SECTION</code>: Registros de archivos</li>
  <li><code>WORKING-STORAGE SECTION</code>: Variables del programa</li>
  <li><code>LINKAGE SECTION</code>: Parámetros de subprogramas</li>
</ul>

<h3>4. PROCEDURE DIVISION</h3>
<p>Contiene el código ejecutable. Es el equivalente al <em>main()</em> de otros lenguajes.</p>

<div class="info-box">
  <span class="info-icon">📌</span>
  <strong>Convención importante:</strong> COBOL tradicional usa columnas fijas. El código ejecutable va en las columnas 8-72. Los comentarios se marcan con <code>*</code> en la columna 7.
</div>`,
      2, 20
    ).lastInsertRowid;

    insertExercise.run(l2id, '¿Cuántas divisiones principales tiene un programa COBOL?',
      JSON.stringify(['2', '3', '4', '5']),
      '4',
      'Un programa COBOL tiene 4 divisiones: IDENTIFICATION, ENVIRONMENT, DATA y PROCEDURE DIVISION.',
      1, 10);
    insertExercise.run(l2id, '¿Cuál es la división que contiene el código ejecutable?',
      JSON.stringify(['IDENTIFICATION DIVISION', 'DATA DIVISION', 'ENVIRONMENT DIVISION', 'PROCEDURE DIVISION']),
      'PROCEDURE DIVISION',
      'La PROCEDURE DIVISION contiene todas las instrucciones ejecutables del programa, como DISPLAY, MOVE, PERFORM y STOP RUN.',
      2, 10);
    insertExercise.run(l2id, '¿Cuál es la primera división obligatoria en COBOL?',
      JSON.stringify(['ENVIRONMENT DIVISION', 'DATA DIVISION', 'IDENTIFICATION DIVISION', 'PROCEDURE DIVISION']),
      'IDENTIFICATION DIVISION',
      'La IDENTIFICATION DIVISION es siempre la primera y es obligatoria. Debe contener al menos el PROGRAM-ID.',
      3, 10);

    // Lección 3
    const l3id = insertLesson.run(
      1,
      'Mi Primer Programa: Hello World',
      `<h2>¡Tu Primer Programa COBOL!</h2>
<p>Vamos a escribir y entender el programa más simple posible en COBOL.</p>

<div class="code-block">
IDENTIFICATION DIVISION.
    PROGRAM-ID. HOLA-MUNDO.
    AUTHOR. ESTUDIANTE.

ENVIRONMENT DIVISION.

DATA DIVISION.
    WORKING-STORAGE SECTION.
        77 WS-MENSAJE PIC X(30) VALUE "Hola, Mundo COBOL!".

PROCEDURE DIVISION.
    DISPLAY WS-MENSAJE
    DISPLAY "Aprendiendo COBOL en 2024"
    STOP RUN.
</div>

<h3>Análisis línea por línea:</h3>

<h4>PROGRAM-ID. HOLA-MUNDO.</h4>
<p>Declara el nombre del programa. Debe ser único, sin espacios (se usan guiones).</p>

<h4>77 WS-MENSAJE PIC X(30) VALUE "Hola, Mundo COBOL!".</h4>
<ul>
  <li><code>77</code>: Nivel de variable independiente</li>
  <li><code>WS-MENSAJE</code>: Nombre de la variable (prefijo WS = Working Storage, por convención)</li>
  <li><code>PIC X(30)</code>: 30 caracteres alfanuméricos</li>
  <li><code>VALUE "..."</code>: Valor inicial</li>
</ul>

<h4>DISPLAY WS-MENSAJE</h4>
<p>Muestra en pantalla el contenido de la variable. También puede mostrar literales directamente.</p>

<h4>STOP RUN.</h4>
<p>Termina la ejecución del programa. Siempre debe ser la última instrucción ejecutada.</p>

<div class="info-box">
  <span class="info-icon">🔧</span>
  <strong>Compilador gratuito:</strong> Puedes probar COBOL instalando <strong>GnuCOBOL</strong> (antes OpenCOBOL), disponible en GNU/Linux, Windows y macOS. Comando: <code>cobc -x hola.cob && ./hola</code>
</div>

<div class="warning-box">
  <span class="info-icon">📝</span>
  <strong>Regla importante:</strong> Cada sentencia en COBOL termina con <strong>punto (.)</strong> al final del párrafo o de grupos de sentencias. Los puntos mal colocados son el error más común en COBOL.
</div>`,
      3, 20
    ).lastInsertRowid;

    insertExercise.run(l3id, '¿Qué sentencia se usa para mostrar texto en pantalla en COBOL?',
      JSON.stringify(['PRINT', 'WRITE', 'DISPLAY', 'OUTPUT']),
      'DISPLAY',
      'La sentencia DISPLAY es la instrucción de salida estándar en COBOL para mostrar texto en pantalla o consola.',
      1, 10);
    insertExercise.run(l3id, '¿Con qué sentencia termina la ejecución de un programa COBOL?',
      JSON.stringify(['END PROGRAM', 'STOP RUN', 'EXIT', 'HALT']),
      'STOP RUN',
      'STOP RUN termina la ejecución del programa y devuelve el control al sistema operativo. Es equivalente al return 0 en C.',
      2, 10);
    insertExercise.run(l3id, '¿Cómo se declara el nombre del programa en COBOL?',
      JSON.stringify(['PROGRAM NAME IS', 'PROGRAM-ID.', 'NAME PROGRAM', 'PROGRAM:']),
      'PROGRAM-ID.',
      'PROGRAM-ID. es la cláusula obligatoria dentro de IDENTIFICATION DIVISION que define el nombre único del programa.',
      3, 10);

    // ─── NIVEL 2: BÁSICO ────────────────────────────────────────────────────────

    // Lección 4
    const l4id = insertLesson.run(
      2,
      'DATA DIVISION y Variables',
      `<h2>DATA DIVISION: El Corazón de los Datos</h2>
<p>En COBOL, <strong>todas las variables</strong> deben declararse en la DATA DIVISION antes de usarse. No hay tipos implícitos ni declaraciones en línea.</p>

<h3>WORKING-STORAGE SECTION</h3>
<p>Es la sección más utilizada. Aquí declaras las variables del programa.</p>

<div class="code-block">
DATA DIVISION.
    WORKING-STORAGE SECTION.
        01 WS-DATOS.
           05 WS-NOMBRE     PIC X(50).
           05 WS-EDAD        PIC 9(3).
           05 WS-SALARIO     PIC 9(7)V99.

        77 WS-CONTADOR       PIC 9(4) VALUE 0.
        77 WS-ACTIVO         PIC X(1) VALUE "S".
</div>

<h3>Números de Nivel</h3>
<table class="cobol-table">
  <tr><th>Nivel</th><th>Uso</th></tr>
  <tr><td>01</td><td>Registro principal o grupo de datos</td></tr>
  <tr><td>02-49</td><td>Subdivisiones de un grupo (05, 10, 15...)</td></tr>
  <tr><td>66</td><td>Alias de otro campo (RENAMES)</td></tr>
  <tr><td>77</td><td>Variable independiente (sin grupo)</td></tr>
  <tr><td>88</td><td>Condición (valor booleano)</td></tr>
</table>

<h3>La Cláusula PIC (PICTURE)</h3>
<p>Define el tipo y tamaño de la variable:</p>
<ul>
  <li><code>PIC X(n)</code>: n caracteres alfanuméricos</li>
  <li><code>PIC 9(n)</code>: n dígitos numéricos</li>
  <li><code>PIC A(n)</code>: n caracteres solo alfabéticos</li>
  <li><code>PIC 9(n)V99</code>: número con 2 decimales (V = punto decimal virtual)</li>
</ul>

<div class="code-block">
* Ejemplos de declaraciones:
77 WS-CODIGO     PIC X(10).      *> 10 caracteres
77 WS-NUMERO     PIC 9(5).       *> 99999 máximo
77 WS-PRECIO     PIC 9(8)V99.    *> 99999999.99 máximo
77 WS-LETRA      PIC A(1).       *> Una letra
</div>

<div class="info-box">
  <span class="info-icon">💡</span>
  <strong>Convención de nombres:</strong> El prefijo <code>WS-</code> en variables indica Working Storage. Es una buena práctica que facilita la lectura del código.
</div>`,
      1, 20
    ).lastInsertRowid;

    insertExercise.run(l4id, '¿Qué cláusula se usa para definir el tipo y tamaño de una variable en COBOL?',
      JSON.stringify(['TYPE', 'FORMAT', 'PIC', 'DEFINE']),
      'PIC',
      'La cláusula PIC (PICTURE) define el tipo de dato y el tamaño máximo de una variable. Por ejemplo, PIC 9(5) define un número de 5 dígitos.',
      1, 10);
    insertExercise.run(l4id, '¿Qué significa PIC 9(5) en COBOL?',
      JSON.stringify(['Una cadena de 5 caracteres alfabéticos', 'Un número entero de hasta 5 dígitos', 'Un decimal de 5 posiciones', 'Un campo de 9 caracteres']),
      'Un número entero de hasta 5 dígitos',
      'PIC 9(5) define una variable numérica entera que puede almacenar hasta 5 dígitos (del 0 al 99999). El 9 indica dígito numérico.',
      2, 10);
    insertExercise.run(l4id, '¿Cuál es el nivel correcto para una variable completamente independiente?',
      JSON.stringify(['01', '05', '77', '88']),
      '77',
      'El nivel 77 se usa para variables elementales independientes que no pertenecen a ningún grupo. El nivel 01 es para registros o grupos, y 88 para condiciones.',
      3, 10);

    // Lección 5
    const l5id = insertLesson.run(
      2,
      'La Sentencia MOVE',
      `<h2>MOVE: Asignación de Valores en COBOL</h2>
<p>En COBOL, la asignación de valores se hace con <strong>MOVE</strong>. No se usa el símbolo <code>=</code> para asignar.</p>

<div class="code-block">
PROCEDURE DIVISION.
    MOVE "Juan Pérez"    TO WS-NOMBRE
    MOVE 25              TO WS-EDAD
    MOVE 1500.50         TO WS-SALARIO
    MOVE WS-NOMBRE       TO WS-NOMBRE-BACKUP
    DISPLAY "Nombre: " WS-NOMBRE
    STOP RUN.
</div>

<h3>Sintaxis</h3>
<div class="code-block">
MOVE {valor o variable} TO {variable-destino} [variable-destino-2 ...]
</div>

<h3>Valores Especiales (Figurativos)</h3>
<table class="cobol-table">
  <tr><th>Constante</th><th>Efecto</th></tr>
  <tr><td>SPACES / SPACE</td><td>Rellena con espacios en blanco</td></tr>
  <tr><td>ZEROS / ZEROES / ZERO</td><td>Rellena con ceros</td></tr>
  <tr><td>HIGH-VALUES</td><td>Rellena con el valor más alto (X'FF')</td></tr>
  <tr><td>LOW-VALUES</td><td>Rellena con el valor más bajo (X'00')</td></tr>
  <tr><td>ALL "X"</td><td>Rellena todo el campo con el carácter "X"</td></tr>
</table>

<div class="code-block">
* Inicializar variables
MOVE SPACES TO WS-NOMBRE
MOVE ZEROS  TO WS-CONTADOR
MOVE ZEROS  TO WS-SALARIO

* Mover a múltiples destinos a la vez
MOVE 0 TO WS-TOTAL WS-SUBTOTAL WS-IVA
</div>

<h3>Conversión implícita</h3>
<p>COBOL convierte automáticamente entre numérico y alfanumérico cuando se hace MOVE. Si el valor es más largo que el destino, se <strong>trunca</strong> (sin error).</p>

<div class="warning-box">
  <span class="info-icon">⚠️</span>
  <strong>Cuidado con truncamiento:</strong> Si haces MOVE de un campo grande a uno pequeño, COBOL trunca sin avisar. Siempre verifica que el destino tenga suficiente espacio.
</div>`,
      2, 20
    ).lastInsertRowid;

    insertExercise.run(l5id, '¿Cuál es la sintaxis correcta de MOVE en COBOL?',
      JSON.stringify(['MOVE variable1 = variable2', 'MOVE variable1 TO variable2', 'SET variable1 TO variable2', 'TRANSFER variable1 TO variable2']),
      'MOVE variable1 TO variable2',
      'La sintaxis de MOVE es: MOVE {origen} TO {destino}. En COBOL no se usa el signo igual (=) para asignaciones.',
      1, 10);
    insertExercise.run(l5id, '¿Qué sucede cuando se hace MOVE SPACES TO WS-NOMBRE?',
      JSON.stringify(['Error de compilación', 'Se llena la variable con espacios en blanco', 'Se borra la variable completamente', 'Se asigna el valor nulo (null)']),
      'Se llena la variable con espacios en blanco',
      'SPACES es una constante figurativa que rellena todo el campo con caracteres de espacio (ASCII 32). Es el equivalente de limpiar una variable de texto.',
      2, 10);
    insertExercise.run(l5id, '¿Qué permite hacer MOVE con múltiples destinos?',
      JSON.stringify(['No es posible', 'MOVE A TO B, C, D', 'MOVE A TO B TO C TO D', 'MOVE A TO B C D']),
      'MOVE A TO B C D',
      'En COBOL puedes mover el mismo valor a varios destinos listándolos después de TO separados por espacio: MOVE 0 TO WS-A WS-B WS-C.',
      3, 10);

    // Lección 6
    const l6id = insertLesson.run(
      2,
      'Tipos de Datos (Cláusula PIC)',
      `<h2>Tipos de Datos en COBOL</h2>
<p>La cláusula PIC define el formato exacto de cada variable. Es fundamental entenderla para manejar datos correctamente.</p>

<h3>Tipos Básicos</h3>
<table class="cobol-table">
  <tr><th>PIC</th><th>Tipo</th><th>Ejemplo</th></tr>
  <tr><td>9(n)</td><td>Numérico entero</td><td>PIC 9(5) → 00042</td></tr>
  <tr><td>X(n)</td><td>Alfanumérico (cualquier carácter)</td><td>PIC X(10) → "Hola 2024"</td></tr>
  <tr><td>A(n)</td><td>Solo letras y espacios</td><td>PIC A(20) → "JUAN PEREZ"</td></tr>
  <tr><td>9(n)V9(m)</td><td>Decimal (V = punto virtual)</td><td>PIC 9(5)V99 → 12345.67</td></tr>
  <tr><td>S9(n)</td><td>Numérico con signo</td><td>PIC S9(5) → -00042</td></tr>
</table>

<h3>Tipos de Almacenamiento (USAGE)</h3>
<div class="code-block">
77 WS-NUM1  PIC 9(5)           USAGE DISPLAY.   *> Texto (default)
77 WS-NUM2  PIC 9(5)           USAGE COMP.      *> Binario (más eficiente)
77 WS-NUM3  PIC 9(5)           USAGE COMP-3.    *> Decimal empaquetado
</div>

<h3>El Nivel 88: Condiciones</h3>
<p>El nivel 88 crea "condiciones booleanas" asociadas a una variable:</p>
<div class="code-block">
77 WS-ESTADO    PIC X(1).
    88 ACTIVO   VALUE "A".
    88 INACTIVO VALUE "I".
    88 BAJA     VALUE "B".

* Uso:
IF ACTIVO
    DISPLAY "Usuario activo"
END-IF
MOVE "I" TO WS-ESTADO
IF INACTIVO
    DISPLAY "Usuario inactivo"
END-IF
</div>

<div class="info-box">
  <span class="info-icon">💡</span>
  <strong>Buena práctica:</strong> Usa <code>COMP-3</code> (decimal empaquetado) para variables numéricas que participan en muchos cálculos. Ocupa la mitad del espacio que DISPLAY y es más rápido en mainframes IBM.
</div>`,
      3, 20
    ).lastInsertRowid;

    insertExercise.run(l6id, '¿Qué tipo de datos almacena PIC A?',
      JSON.stringify(['Solo números', 'Solo letras y espacios', 'Cualquier carácter alfanumérico', 'Solo caracteres especiales']),
      'Solo letras y espacios',
      'PIC A acepta únicamente caracteres alfabéticos (A-Z, a-z) y espacios. Para cualquier carácter se usa PIC X.',
      1, 10);
    insertExercise.run(l6id, '¿Cómo se declara un número con 2 decimales en COBOL?',
      JSON.stringify(['PIC 9(5).2', 'PIC 9(5)V99', 'PIC 9(5)D2', 'PIC 9(5),99']),
      'PIC 9(5)V99',
      'La V indica el punto decimal virtual en COBOL. PIC 9(5)V99 almacena un número como 12345.67 (5 enteros + 2 decimales). La V no ocupa espacio físico.',
      2, 10);
    insertExercise.run(l6id, '¿Para qué sirve el nivel 88 en COBOL?',
      JSON.stringify(['Para declarar arreglos', 'Para definir condiciones booleanas sobre una variable', 'Para variables de solo lectura', 'Para constantes globales']),
      'Para definir condiciones booleanas sobre una variable',
      'El nivel 88 define nombres de condición. Cuando la variable padre tiene el valor especificado, la condición es verdadera. Facilita mucho la legibilidad del código.',
      3, 10);

    // ─── NIVEL 3: INTERMEDIO ────────────────────────────────────────────────────

    // Lección 7
    const l7id = insertLesson.run(
      3,
      'Operaciones Aritméticas',
      `<h2>Aritmética en COBOL</h2>
<p>COBOL proporciona sentencias aritméticas explícitas y también la sentencia <strong>COMPUTE</strong> para expresiones complejas.</p>

<h3>Sentencias Aritméticas Básicas</h3>
<div class="code-block">
* ADD - Suma
ADD 100         TO WS-TOTAL
ADD WS-A        TO WS-B GIVING WS-RESULTADO
ADD WS-A WS-B WS-C TO WS-TOTAL

* SUBTRACT - Resta
SUBTRACT 50     FROM WS-TOTAL
SUBTRACT WS-COSTO FROM WS-PRECIO GIVING WS-GANANCIA

* MULTIPLY - Multiplicación
MULTIPLY 2      BY WS-VALOR
MULTIPLY WS-PRECIO BY WS-CANTIDAD GIVING WS-TOTAL

* DIVIDE - División
DIVIDE 2        INTO WS-VALOR
DIVIDE WS-TOTAL BY 12 GIVING WS-MENSUAL REMAINDER WS-RESTO
</div>

<h3>COMPUTE: Expresiones Complejas</h3>
<div class="code-block">
COMPUTE WS-AREA    = WS-LARGO * WS-ANCHO
COMPUTE WS-IMC     = WS-PESO / (WS-TALLA ** 2)
COMPUTE WS-INTERES = WS-CAPITAL * WS-TASA / 100
COMPUTE WS-TOTAL   = (WS-SUBTOTAL + WS-IVA) - WS-DESCUENTO
</div>

<h3>Manejo de Errores: ON SIZE ERROR</h3>
<div class="code-block">
ADD WS-MONTO TO WS-ACUMULADO
    ON SIZE ERROR
        DISPLAY "¡Error: desbordamiento numérico!"
        MOVE 0 TO WS-ACUMULADO
    NOT ON SIZE ERROR
        DISPLAY "Suma exitosa: " WS-ACUMULADO
END-ADD
</div>

<h3>ROUNDED</h3>
<div class="code-block">
* Redondea el resultado al campo destino
COMPUTE WS-PRECIO ROUNDED = WS-COSTO * 1.16
DIVIDE 3 INTO WS-TOTAL ROUNDED
</div>

<div class="info-box">
  <span class="info-icon">💡</span>
  <strong>Operadores en COMPUTE:</strong> + (suma), - (resta), * (multiplicación), / (división), ** (potencia). La precedencia es igual que en matemáticas.
</div>`,
      1, 20
    ).lastInsertRowid;

    insertExercise.run(l7id, '¿Cuál es la forma correcta de sumar WS-A y WS-B guardando en WS-TOTAL?',
      JSON.stringify(['WS-TOTAL = WS-A + WS-B', 'ADD WS-A TO WS-B GIVING WS-TOTAL', 'SUM WS-A, WS-B INTO WS-TOTAL', 'COMPUTE WS-TOTAL ADD WS-A + WS-B']),
      'ADD WS-A TO WS-B GIVING WS-TOTAL',
      'La cláusula GIVING en ADD guarda el resultado en una variable diferente sin modificar los operandos. Sin GIVING, se suma directamente al segundo operando.',
      1, 10);
    insertExercise.run(l7id, '¿Qué cláusula captura el desbordamiento aritmético en COBOL?',
      JSON.stringify(['ON ERROR', 'SIZE ERROR', 'ON SIZE ERROR', 'OVERFLOW CHECK']),
      'ON SIZE ERROR',
      'ON SIZE ERROR captura el desbordamiento numérico (cuando el resultado no cabe en la variable destino). Se puede usar con ADD, SUBTRACT, MULTIPLY, DIVIDE y COMPUTE.',
      2, 10);
    insertExercise.run(l7id, '¿Qué sentencia usa COBOL para calcular una potencia?',
      JSON.stringify(['POW(x, n)', 'x ^ n', 'x ** n en COMPUTE', 'POWER x TO n']),
      'x ** n en COMPUTE',
      'En COMPUTE se usa ** para potencias: COMPUTE WS-RESULTADO = WS-BASE ** WS-EXPONENTE. No existe operador de potencia en ADD/MULTIPLY.',
      3, 10);

    // Lección 8
    const l8id = insertLesson.run(
      3,
      'Sentencias Condicionales',
      `<h2>Control de Flujo: IF y EVALUATE</h2>

<h3>IF / ELSE / END-IF</h3>
<div class="code-block">
IF WS-EDAD >= 18
    DISPLAY "Mayor de edad"
    MOVE "A" TO WS-CATEGORIA
ELSE
    DISPLAY "Menor de edad"
    MOVE "M" TO WS-CATEGORIA
END-IF
</div>

<h3>Operadores de Comparación</h3>
<table class="cobol-table">
  <tr><th>Operador</th><th>Símbolo alternativo</th></tr>
  <tr><td>EQUAL TO / =</td><td>IS EQUAL TO</td></tr>
  <tr><td>NOT EQUAL TO</td><td>IS NOT =</td></tr>
  <tr><td>GREATER THAN / &gt;</td><td>IS GREATER THAN</td></tr>
  <tr><td>LESS THAN / &lt;</td><td>IS LESS THAN</td></tr>
  <tr><td>GREATER THAN OR EQUAL TO / &gt;=</td><td>—</td></tr>
</table>

<h3>Condiciones Compuestas</h3>
<div class="code-block">
IF WS-EDAD >= 18 AND WS-EDAD <= 65
    DISPLAY "En edad laboral"
END-IF

IF WS-CODIGO = "A" OR WS-CODIGO = "B" OR WS-CODIGO = "C"
    DISPLAY "Código válido"
END-IF
</div>

<h3>EVALUATE: El SWITCH de COBOL</h3>
<p>Equivalente al <code>switch/case</code> de otros lenguajes. Es mucho más potente.</p>
<div class="code-block">
EVALUATE WS-OPCION
    WHEN 1
        PERFORM PROC-ALTA
    WHEN 2
        PERFORM PROC-BAJA
    WHEN 3 THRU 5
        PERFORM PROC-CONSULTA
    WHEN "X" "Y"
        PERFORM PROC-ESPECIAL
    WHEN OTHER
        DISPLAY "Opción no válida"
END-EVALUATE

* EVALUATE TRUE (evalúa condiciones)
EVALUATE TRUE
    WHEN WS-NOTA >= 90
        MOVE "A" TO WS-CALIFICACION
    WHEN WS-NOTA >= 70
        MOVE "B" TO WS-CALIFICACION
    WHEN OTHER
        MOVE "F" TO WS-CALIFICACION
END-EVALUATE
</div>

<div class="info-box">
  <span class="info-icon">💡</span>
  <strong>END-IF obligatorio:</strong> En COBOL moderno (85 en adelante) siempre usa END-IF para cerrar el bloque IF. Evita el punto final que cierra el párrafo entero.
</div>`,
      2, 20
    ).lastInsertRowid;

    insertExercise.run(l8id, '¿Con qué se cierra correctamente un bloque IF en COBOL moderno?',
      JSON.stringify(['ENDIF', 'END-IF', 'FI', 'CLOSE-IF']),
      'END-IF',
      'END-IF es el delimitador de alcance del bloque IF en COBOL 85 y posteriores. ENDIF (sin guión) no es válido en COBOL.',
      1, 10);
    insertExercise.run(l8id, '¿Cuál es el equivalente COBOL de un switch/case?',
      JSON.stringify(['SELECT', 'WHEN', 'EVALUATE', 'CASE']),
      'EVALUATE',
      'EVALUATE es el equivalente al switch de C/Java o al match de Python. Es más potente porque puede evaluar múltiples condiciones con EVALUATE TRUE.',
      2, 10);
    insertExercise.run(l8id, '¿Cómo se expresa "diferente de" en COBOL?',
      JSON.stringify(['!=', '<>', 'NOT EQUAL TO', '/=']),
      'NOT EQUAL TO',
      'En COBOL se usa NOT EQUAL TO o simplemente NOT = para comparar desigualdad. También es válido escribir el símbolo <>  dependiendo del compilador.',
      3, 10);

    // Lección 9
    const l9id = insertLesson.run(
      3,
      'Bucles con PERFORM',
      `<h2>Iteración en COBOL: PERFORM</h2>
<p><strong>PERFORM</strong> es la sentencia de bucle de COBOL. Puede llamar a párrafos externos o ejecutar un bloque en línea.</p>

<h3>PERFORM básico (llamada a párrafo)</h3>
<div class="code-block">
PROCEDURE DIVISION.
    PERFORM MOSTRAR-SALUDO
    STOP RUN.

MOSTRAR-SALUDO.
    DISPLAY "¡Hola desde un párrafo COBOL!".
</div>

<h3>PERFORM TIMES (repetición fija)</h3>
<div class="code-block">
PERFORM 5 TIMES
    DISPLAY "Iteración " WS-CONT
    ADD 1 TO WS-CONT
END-PERFORM

* O llamando a un párrafo:
PERFORM PROCESAR-REGISTRO 10 TIMES
</div>

<h3>PERFORM UNTIL (bucle condicional)</h3>
<div class="code-block">
MOVE 1 TO WS-CONT
PERFORM UNTIL WS-CONT > 10
    DISPLAY "Contador: " WS-CONT
    ADD 1 TO WS-CONT
END-PERFORM

* Con TEST AFTER (do-while)
PERFORM WITH TEST AFTER
    UNTIL WS-RESPUESTA = "N"
    DISPLAY "¿Continuar? (S/N): "
    ACCEPT WS-RESPUESTA
END-PERFORM
</div>

<h3>PERFORM VARYING (bucle con índice)</h3>
<div class="code-block">
PERFORM VARYING WS-I FROM 1 BY 1
    UNTIL WS-I > 100
    ADD WS-I TO WS-SUMA
END-PERFORM

* Bucles anidados:
PERFORM VARYING WS-FILA FROM 1 BY 1 UNTIL WS-FILA > 3
    AFTER WS-COL FROM 1 BY 1 UNTIL WS-COL > 3
        DISPLAY WS-FILA " x " WS-COL " = "
        COMPUTE WS-RESULTADO = WS-FILA * WS-COL
        DISPLAY WS-RESULTADO
    END-PERFORM
END-PERFORM
</div>

<div class="warning-box">
  <span class="info-icon">⚠️</span>
  <strong>Cuidado con bucles infinitos:</strong> Si la condición UNTIL nunca se cumple, el programa no tiene mecanismo de interrupción automática. Verifica siempre que la variable de control se modifica dentro del bucle.
</div>`,
      3, 20
    ).lastInsertRowid;

    insertExercise.run(l9id, '¿Cuál es la sentencia de bucle principal en COBOL?',
      JSON.stringify(['LOOP', 'WHILE', 'DO', 'PERFORM']),
      'PERFORM',
      'PERFORM es la sentencia de iteración de COBOL. Puede ejecutar bloques en línea o llamar a párrafos externos repetidamente.',
      1, 10);
    insertExercise.run(l9id, '¿Cómo se hace un bucle que se repite exactamente 10 veces?',
      JSON.stringify(['PERFORM 10 TIMES', 'LOOP 10 TIMES', 'REPEAT 10', 'DO 10 TIMES']),
      'PERFORM 10 TIMES',
      'PERFORM n TIMES ejecuta el bloque un número fijo de veces. Es el equivalente al "for i in range(n)" de Python o "for(int i=0; i<n; i++)" de C.',
      2, 10);
    insertExercise.run(l9id, '¿Qué hace PERFORM WITH TEST AFTER?',
      JSON.stringify(['Ejecuta el bucle solo si la condición es verdadera', 'Evalúa la condición al final (equivalente a do-while)', 'Detiene el bucle después del primer ciclo', 'Ejecuta el párrafo en paralelo']),
      'Evalúa la condición al final (equivalente a do-while)',
      'PERFORM WITH TEST AFTER evalúa la condición UNTIL al final de cada iteración, garantizando que el bloque se ejecuta al menos una vez. Es el equivalente al do-while de C/Java.',
      3, 10);

    // ─── NIVEL 4: AVANZADO ──────────────────────────────────────────────────────

    // Lección 10
    const l10id = insertLesson.run(
      4,
      'Manejo de Archivos',
      `<h2>Archivos en COBOL</h2>
<p>COBOL fue diseñado desde el principio para el procesamiento de archivos. Es uno de sus puntos más fuertes.</p>

<h3>Declaración de Archivos</h3>
<div class="code-block">
ENVIRONMENT DIVISION.
    INPUT-OUTPUT SECTION.
        FILE-CONTROL.
            SELECT ARCHIVO-CLIENTES
                ASSIGN TO "clientes.dat"
                ORGANIZATION IS SEQUENTIAL
                ACCESS MODE IS SEQUENTIAL
                FILE STATUS IS WS-STATUS.

DATA DIVISION.
    FILE SECTION.
        FD ARCHIVO-CLIENTES
            RECORD CONTAINS 80 CHARACTERS.
        01 REG-CLIENTE.
           05 RC-ID       PIC 9(5).
           05 RC-NOMBRE   PIC X(30).
           05 RC-SALDO    PIC 9(10)V99.

    WORKING-STORAGE SECTION.
        77 WS-STATUS     PIC XX.
        77 WS-FIN-ARCH   PIC X VALUE "N".
</div>

<h3>Operaciones de Archivo</h3>
<div class="code-block">
PROCEDURE DIVISION.
    OPEN INPUT ARCHIVO-CLIENTES
    
    PERFORM UNTIL WS-FIN-ARCH = "S"
        READ ARCHIVO-CLIENTES
            AT END
                MOVE "S" TO WS-FIN-ARCH
            NOT AT END
                DISPLAY RC-NOMBRE " - Saldo: " RC-SALDO
        END-READ
    END-PERFORM
    
    CLOSE ARCHIVO-CLIENTES
    STOP RUN.
</div>

<h3>Modos de Apertura</h3>
<table class="cobol-table">
  <tr><th>Modo</th><th>Uso</th></tr>
  <tr><td>OPEN INPUT</td><td>Solo lectura</td></tr>
  <tr><td>OPEN OUTPUT</td><td>Escritura (crea o sobreescribe)</td></tr>
  <tr><td>OPEN EXTEND</td><td>Añadir al final del archivo</td></tr>
  <tr><td>OPEN I-O</td><td>Lectura y escritura</td></tr>
</table>

<div class="info-box">
  <span class="info-icon">💡</span>
  <strong>FILE STATUS:</strong> Después de cada operación, verifica WS-STATUS. El valor "00" indica éxito, "10" es fin de archivo, "35" es archivo no encontrado.
</div>`,
      1, 20
    ).lastInsertRowid;

    insertExercise.run(l10id, '¿En qué sección se declaran los descriptores de archivo (FD)?',
      JSON.stringify(['WORKING-STORAGE SECTION', 'FILE SECTION', 'LINKAGE SECTION', 'LOCAL-STORAGE SECTION']),
      'FILE SECTION',
      'Los FD (File Descriptors) se declaran en la FILE SECTION dentro de la DATA DIVISION. Aquí se definen la estructura de los registros de cada archivo.',
      1, 10);
    insertExercise.run(l10id, '¿Qué modo se usa para leer un archivo existente?',
      JSON.stringify(['OPEN WRITE', 'OPEN OUTPUT', 'OPEN INPUT', 'OPEN READ']),
      'OPEN INPUT',
      'OPEN INPUT abre el archivo en modo solo lectura. Si intentas escribir con este modo, obtendrás un error de estado de archivo.',
      2, 10);
    insertExercise.run(l10id, '¿Qué cláusula detecta el fin del archivo al leer?',
      JSON.stringify(['EOF', 'END-OF-FILE', 'AT END', 'FILE-STATUS = "10"']),
      'AT END',
      'AT END es la cláusula dentro del READ que se ejecuta cuando se alcanza el final del archivo. Es equivalente a verificar FILE-STATUS = "10".',
      3, 10);

    // Lección 11
    const l11id = insertLesson.run(
      4,
      'Tablas en COBOL (Arrays)',
      `<h2>Tablas (Arrays) en COBOL</h2>
<p>COBOL llama "tablas" a lo que otros lenguajes llaman arrays. Se definen con la cláusula <strong>OCCURS</strong>.</p>

<h3>Definición de una Tabla</h3>
<div class="code-block">
DATA DIVISION.
    WORKING-STORAGE SECTION.
        01 WS-TABLA-VENTAS.
           05 WS-VENTA OCCURS 12 TIMES.
              10 WS-MES      PIC X(10).
              10 WS-MONTO    PIC 9(10)V99.
              10 WS-UNIDADES PIC 9(6).

        01 WS-NOTAS.
           05 WS-NOTA OCCURS 5 TIMES PIC 9(3).
</div>

<h3>Acceso con Subíndice</h3>
<div class="code-block">
* Acceso directo (subíndice entre paréntesis)
MOVE "Enero"  TO WS-MES(1)
MOVE 15000.00 TO WS-MONTO(1)
MOVE "Febrero" TO WS-MES(2)

* Acceso con variable
PERFORM VARYING WS-I FROM 1 BY 1 UNTIL WS-I > 12
    DISPLAY WS-MES(WS-I) ": " WS-MONTO(WS-I)
END-PERFORM
</div>

<h3>Tablas con INDEXED BY</h3>
<div class="code-block">
01 WS-INVENTARIO.
   05 WS-PRODUCTO OCCURS 100 TIMES
      INDEXED BY IDX-PROD.
      10 WS-CODIGO    PIC X(10).
      10 WS-NOMBRE    PIC X(30).
      10 WS-EXISTENCIA PIC 9(6).

* Uso con índice:
SET IDX-PROD TO 1
SEARCH WS-PRODUCTO
    AT END DISPLAY "No encontrado"
    WHEN WS-CODIGO(IDX-PROD) = WS-BUSCAR
        DISPLAY "Encontrado: " WS-NOMBRE(IDX-PROD)
END-SEARCH
</div>

<h3>OCCURS con DEPENDING ON (tabla dinámica)</h3>
<div class="code-block">
77 WS-TOTAL-ITEMS  PIC 9(3).
01 WS-LISTA.
   05 WS-ITEM OCCURS 1 TO 50 TIMES
      DEPENDING ON WS-TOTAL-ITEMS
      PIC X(20).
</div>

<div class="info-box">
  <span class="info-icon">💡</span>
  <strong>Diferencia clave:</strong> Los subíndices COBOL empiezan en 1 (no en 0 como en C/Java/Python). Un array de OCCURS 10 TIMES va del elemento 1 al 10.
</div>`,
      2, 20
    ).lastInsertRowid;

    insertExercise.run(l11id, '¿Qué cláusula define una tabla (array) en COBOL?',
      JSON.stringify(['ARRAY', 'TABLE', 'OCCURS', 'REPEAT']),
      'OCCURS',
      'La cláusula OCCURS define una tabla en COBOL. Por ejemplo: 05 WS-ITEM OCCURS 10 TIMES define 10 elementos del mismo tipo.',
      1, 10);
    insertExercise.run(l11id, '¿Cómo se accede al tercer elemento de WS-TABLA?',
      JSON.stringify(['WS-TABLA[3]', 'WS-TABLA(3)', 'WS-TABLA{3}', 'WS-TABLA->3']),
      'WS-TABLA(3)',
      'En COBOL los subíndices se escriben entre paréntesis: WS-TABLA(3). A diferencia de C/Java que usan corchetes [].',
      2, 10);
    insertExercise.run(l11id, 'Para una tabla con OCCURS 10 TIMES, ¿cuál es el primer índice válido?',
      JSON.stringify(['0', '1', '-1', 'Depende del compilador']),
      '1',
      'Los índices en COBOL comienzan en 1, no en 0. Para OCCURS 10 TIMES los índices válidos son del 1 al 10. Usar el índice 0 causa un error de referencia.',
      3, 10);

    // Lección 12
    const l12id = insertLesson.run(
      4,
      'STRING y UNSTRING',
      `<h2>Manipulación de Cadenas: STRING y UNSTRING</h2>

<h3>STRING: Concatenar Cadenas</h3>
<p>Une múltiples campos en uno solo, similar al <code>concat()</code> o <code>+</code> de otros lenguajes.</p>

<div class="code-block">
DATA DIVISION.
    WORKING-STORAGE SECTION.
        77 WS-NOMBRE     PIC X(20) VALUE "Juan".
        77 WS-APELLIDO   PIC X(20) VALUE "Pérez".
        77 WS-COMPLETO   PIC X(50).
        77 WS-PUNTERO    PIC 9(3).

PROCEDURE DIVISION.
    MOVE 1 TO WS-PUNTERO
    STRING WS-NOMBRE   DELIMITED BY SPACE
           ", "        DELIMITED BY SIZE
           WS-APELLIDO DELIMITED BY SPACE
       INTO WS-COMPLETO
       WITH POINTER WS-PUNTERO
    DISPLAY WS-COMPLETO   *> "Juan, Pérez"
    STOP RUN.
</div>

<h3>Cláusulas de STRING</h3>
<ul>
  <li><code>DELIMITED BY SPACE</code>: Para cuando encuentra un espacio</li>
  <li><code>DELIMITED BY SIZE</code>: Usa todo el campo, incluyendo espacios</li>
  <li><code>WITH POINTER</code>: Variable que indica la posición actual de escritura</li>
</ul>

<h3>UNSTRING: Dividir Cadenas</h3>
<p>Divide un campo en múltiples partes según un delimitador.</p>

<div class="code-block">
DATA DIVISION.
    WORKING-STORAGE SECTION.
        77 WS-LINEA    PIC X(50) VALUE "Juan,25,Programador".
        77 WS-NOMBRE   PIC X(20).
        77 WS-EDAD     PIC 9(3).
        77 WS-PUESTO   PIC X(20).
        77 WS-CONT     PIC 9(2).

PROCEDURE DIVISION.
    UNSTRING WS-LINEA DELIMITED BY ","
        INTO WS-NOMBRE
             WS-EDAD
             WS-PUESTO
        TALLYING IN WS-CONT
    DISPLAY WS-NOMBRE   *> "Juan"
    DISPLAY WS-EDAD     *> 25
    DISPLAY WS-PUESTO   *> "Programador"
    STOP RUN.
</div>

<h3>INSPECT: Buscar y Reemplazar</h3>
<div class="code-block">
* Contar ocurrencias
INSPECT WS-TEXTO TALLYING WS-CONT FOR ALL "A"

* Reemplazar
INSPECT WS-TEXTO REPLACING ALL "," BY ";"
INSPECT WS-TEXTO REPLACING LEADING SPACES BY ZEROS
</div>`,
      3, 20
    ).lastInsertRowid;

    insertExercise.run(l12id, '¿Qué sentencia se usa para concatenar cadenas en COBOL?',
      JSON.stringify(['CONCAT', 'JOIN', 'STRING', 'MERGE']),
      'STRING',
      'STRING une múltiples campos en uno. A diferencia de otros lenguajes, no usa operador +, sino la sentencia STRING ... INTO.',
      1, 10);
    insertExercise.run(l12id, '¿Qué sentencia divide una cadena en partes en COBOL?',
      JSON.stringify(['SPLIT', 'DIVIDE', 'SEPARATE', 'UNSTRING']),
      'UNSTRING',
      'UNSTRING divide un campo usando un delimitador y coloca cada parte en variables separadas. Es el equivalente al split() de Python o JavaScript.',
      2, 10);
    insertExercise.run(l12id, '¿Qué hace DELIMITED BY SPACE en STRING?',
      JSON.stringify(['Añade un espacio entre campos', 'Copia el campo hasta el primer espacio', 'Ignora los espacios al inicio', 'Rellena con espacios el destino']),
      'Copia el campo hasta el primer espacio',
      'DELIMITED BY SPACE copia el contenido del campo hasta encontrar el primer carácter de espacio, ignorando el resto. Útil para nombres o palabras sin espacios intermedios.',
      3, 10);

    // ─── NIVEL 5: EXPERTO ───────────────────────────────────────────────────────

    // Lección 13
    const l13id = insertLesson.run(
      5,
      'Subprogramas y CALL',
      `<h2>Modularización: CALL y Subprogramas</h2>
<p>COBOL permite dividir la lógica en subprogramas reutilizables usando la sentencia <strong>CALL</strong>.</p>

<h3>Programa Llamador</h3>
<div class="code-block">
IDENTIFICATION DIVISION.
    PROGRAM-ID. PROG-PRINCIPAL.

DATA DIVISION.
    WORKING-STORAGE SECTION.
        77 WS-NUMERO   PIC 9(5) VALUE 25.
        77 WS-RAIZ     PIC 9(5)V9(4).
        77 WS-MENSAJE  PIC X(50).

PROCEDURE DIVISION.
    CALL 'CALCULAR-RAIZ' USING BY REFERENCE WS-NUMERO
                                BY REFERENCE WS-RAIZ
    DISPLAY "La raíz de " WS-NUMERO " es " WS-RAIZ
    STOP RUN.
</div>

<h3>Subprograma Llamado</h3>
<div class="code-block">
IDENTIFICATION DIVISION.
    PROGRAM-ID. CALCULAR-RAIZ.

DATA DIVISION.
    LINKAGE SECTION.
        77 LS-NUMERO   PIC 9(5).
        77 LS-RAIZ     PIC 9(5)V9(4).

PROCEDURE DIVISION USING LS-NUMERO LS-RAIZ.
    COMPUTE LS-RAIZ = LS-NUMERO ** 0.5
    STOP RUN.
</div>

<h3>BY REFERENCE vs BY CONTENT</h3>
<table class="cobol-table">
  <tr><th>Modo</th><th>Efecto</th></tr>
  <tr><td>BY REFERENCE</td><td>Pasa la dirección de memoria (default). Cambios en el subprograma afectan al llamador.</td></tr>
  <tr><td>BY CONTENT</td><td>Pasa una copia. Cambios en el subprograma NO afectan al llamador.</td></tr>
  <tr><td>BY VALUE</td><td>Similar a CONTENT pero para literales y constantes.</td></tr>
</table>

<h3>LINKAGE SECTION</h3>
<p>Es la sección especial del subprograma donde se declaran los parámetros que recibe. Los nombres pueden ser distintos al llamador, pero los tipos deben coincidir.</p>

<div class="info-box">
  <span class="info-icon">💡</span>
  <strong>Módulos compartidos:</strong> En producción, los subprogramas COBOL se compilan por separado y se llaman dinámicamente. Esto permite actualizar módulos sin recompilar todo el sistema.
</div>`,
      1, 20
    ).lastInsertRowid;

    insertExercise.run(l13id, '¿Qué sentencia se usa para llamar a un subprograma externo en COBOL?',
      JSON.stringify(['INVOKE', 'RUN', 'CALL', 'EXECUTE']),
      'CALL',
      'CALL invoca un subprograma externo. La sintaxis es: CALL "NOMBRE-PROGRAMA" USING parámetros.',
      1, 10);
    insertExercise.run(l13id, '¿En qué sección del subprograma se declaran los parámetros recibidos?',
      JSON.stringify(['WORKING-STORAGE SECTION', 'FILE SECTION', 'LINKAGE SECTION', 'INPUT SECTION']),
      'LINKAGE SECTION',
      'La LINKAGE SECTION en el subprograma declara los parámetros que recibe del llamador. Esta sección no reserva memoria propia, apunta a la memoria del llamador.',
      2, 10);
    insertExercise.run(l13id, '¿Qué modo de paso de parámetros impide que el subprograma modifique la variable original?',
      JSON.stringify(['BY REFERENCE', 'BY CONTENT', 'BY POINTER', 'BY COPY']),
      'BY CONTENT',
      'BY CONTENT pasa una copia del valor, por lo que las modificaciones en el subprograma no afectan a la variable original del llamador. BY REFERENCE pasa la dirección, permitiendo modificar el original.',
      3, 10);

    // Lección 14
    const l14id = insertLesson.run(
      5,
      'COBOL y SQL Embebido',
      `<h2>SQL Embebido en COBOL</h2>
<p>COBOL puede ejecutar sentencias SQL directamente en el código usando bloques <strong>EXEC SQL ... END-EXEC</strong>. Esto se llama SQL embebido o Embedded SQL.</p>

<h3>Estructura básica</h3>
<div class="code-block">
DATA DIVISION.
    WORKING-STORAGE SECTION.
        EXEC SQL
            INCLUDE SQLCA
        END-EXEC.
        
        77 WS-ID        PIC 9(5).
        77 WS-NOMBRE    PIC X(50).
        77 WS-SALDO     PIC 9(10)V99.
</div>

<h3>Consulta SELECT con variables host</h3>
<div class="code-block">
PROCEDURE DIVISION.
    MOVE 1001 TO WS-ID
    
    EXEC SQL
        SELECT NOMBRE, SALDO
        INTO :WS-NOMBRE, :WS-SALDO
        FROM CLIENTES
        WHERE ID = :WS-ID
    END-EXEC
    
    IF SQLCODE = 0
        DISPLAY "Cliente: " WS-NOMBRE
        DISPLAY "Saldo:   " WS-SALDO
    ELSE IF SQLCODE = 100
        DISPLAY "Cliente no encontrado"
    ELSE
        DISPLAY "Error SQL: " SQLCODE
    END-IF
    STOP RUN.
</div>

<h3>Operaciones DML</h3>
<div class="code-block">
* INSERT
EXEC SQL
    INSERT INTO CLIENTES (ID, NOMBRE, SALDO)
    VALUES (:WS-ID, :WS-NOMBRE, :WS-SALDO)
END-EXEC

* UPDATE
EXEC SQL
    UPDATE CLIENTES
    SET SALDO = :WS-NUEVO-SALDO
    WHERE ID = :WS-ID
END-EXEC

* DELETE
EXEC SQL
    DELETE FROM CLIENTES
    WHERE ID = :WS-ID
END-EXEC
</div>

<h3>SQLCA y Códigos de Estado</h3>
<table class="cobol-table">
  <tr><th>SQLCODE</th><th>Significado</th></tr>
  <tr><td>0</td><td>Éxito</td></tr>
  <tr><td>100</td><td>Sin filas encontradas (NOT FOUND)</td></tr>
  <tr><td>Negativo</td><td>Error en la operación SQL</td></tr>
</table>

<div class="info-box">
  <span class="info-icon">💡</span>
  <strong>Variables host:</strong> Las variables COBOL usadas en SQL van precedidas de dos puntos <code>:</code>. Esto las distingue de los nombres de columnas SQL.
</div>`,
      2, 20
    ).lastInsertRowid;

    insertExercise.run(l14id, '¿Cómo se inicia un bloque SQL embebido en COBOL?',
      JSON.stringify(['BEGIN SQL', 'START SQL', 'EXEC SQL', 'RUN SQL']),
      'EXEC SQL',
      'Los bloques SQL embebido en COBOL siempre comienzan con EXEC SQL y terminan con END-EXEC. Este es el estándar desde COBOL-74.',
      1, 10);
    insertExercise.run(l14id, '¿Cómo se indican las variables COBOL dentro de una sentencia SQL embebida?',
      JSON.stringify(['Con @ antes: @WS-VAR', 'Con : antes: :WS-VAR', 'Entre llaves: {WS-VAR}', 'Entre paréntesis: (WS-VAR)']),
      'Con : antes: :WS-VAR',
      'Las variables host COBOL en SQL embebido llevan el prefijo : (dos puntos). Esto distingue las variables COBOL de los identificadores SQL (nombres de columnas, tablas).',
      2, 10);
    insertExercise.run(l14id, '¿Qué valor de SQLCODE indica que no se encontraron filas?',
      JSON.stringify(['0', '-1', '100', '404']),
      '100',
      'SQLCODE = 100 indica "no rows found" (sin filas encontradas), equivalente a NOT FOUND. SQLCODE = 0 es éxito. Valores negativos son errores.',
      3, 10);

    // Lección 15
    const l15id = insertLesson.run(
      5,
      'COBOL Moderno y OO-COBOL',
      `<h2>COBOL en el Siglo XXI</h2>
<p>COBOL ha evolucionado enormemente desde 1959. Las versiones modernas incluyen soporte orientado a objetos, XML, JSON y más.</p>

<h3>Versiones de COBOL</h3>
<table class="cobol-table">
  <tr><th>Versión</th><th>Año</th><th>Novedades clave</th></tr>
  <tr><td>COBOL-60</td><td>1960</td><td>Primera versión estándar</td></tr>
  <tr><td>COBOL-74</td><td>1974</td><td>SQL embebido, mejoras</td></tr>
  <tr><td>COBOL-85</td><td>1985</td><td>END-IF, END-PERFORM, mejoras estructuradas</td></tr>
  <tr><td>COBOL 2002</td><td>2002</td><td>Orientación a objetos, Unicode, punteros</td></tr>
  <tr><td>COBOL 2014</td><td>2014</td><td>Mejoras OO, flotante, más tipos</td></tr>
</table>

<h3>COBOL Orientado a Objetos</h3>
<div class="code-block">
CLASS-ID. Cuenta INHERITS Base.
ENVIRONMENT DIVISION.
DATA DIVISION.
    CLASS-DATA SECTION.
        01 Saldo PIC 9(10)V99.

PROCEDURE DIVISION.
METHOD-ID. Depositar.
    DATA DIVISION.
        LINKAGE SECTION.
            01 LK-Monto PIC 9(10)V99.
    PROCEDURE DIVISION USING LK-Monto.
        ADD LK-Monto TO Saldo
        EXIT METHOD.
END METHOD Depositar.
END CLASS Cuenta.
</div>

<h3>Compiladores COBOL actuales</h3>
<ul>
  <li><strong>IBM Enterprise COBOL:</strong> El más usado en mainframes z/OS. Estándar en banca.</li>
  <li><strong>GnuCOBOL:</strong> Gratuito y de código abierto. Compila a C. Disponible en Windows/Linux/Mac.</li>
  <li><strong>Micro Focus COBOL:</strong> Para entornos Windows y UNIX empresariales.</li>
  <li><strong>COBOL on Wheels:</strong> COBOL en la nube (AWS, Azure).</li>
</ul>

<h3>COBOL y el Futuro</h3>
<div class="code-block">
* COBOL puede manejar JSON nativamente (COBOL 2023):
DATA DIVISION.
    WORKING-STORAGE SECTION.
        01 WS-JSON-TEXT PIC X(500).

PROCEDURE DIVISION.
    JSON GENERATE WS-JSON-TEXT
        FROM WS-CLIENTE-DATA
    END-JSON
</div>

<div class="info-box">
  <span class="info-icon">🚀</span>
  <strong>COBOL sigue vigente:</strong> IBM, Broadcom (Micro Focus) y la comunidad GnuCOBOL continúan desarrollando activamente COBOL. En 2020, durante la pandemia, EE.UU. necesitó urgentemente desarrolladores COBOL para sus sistemas de desempleo.
</div>`,
      3, 20
    ).lastInsertRowid;

    insertExercise.run(l15id, '¿En qué versión de COBOL se introdujo soporte orientado a objetos?',
      JSON.stringify(['COBOL-74', 'COBOL-85', 'COBOL 2002', 'COBOL 2014']),
      'COBOL 2002',
      'COBOL 2002 (ISO/IEC 1989:2002) introdujo la orientación a objetos completa, incluyendo clases, herencia, polimorfismo y punteros.',
      1, 10);
    insertExercise.run(l15id, '¿Qué compilador COBOL es gratuito y de código abierto?',
      JSON.stringify(['IBM Enterprise COBOL', 'Micro Focus COBOL', 'GnuCOBOL', 'Visual COBOL']),
      'GnuCOBOL',
      'GnuCOBOL (antes OpenCOBOL) es el compilador COBOL libre más popular. Convierte código COBOL a C y lo compila. Disponible en Windows, Linux y macOS.',
      2, 10);
    insertExercise.run(l15id, 'Aproximadamente, ¿cuántas líneas de código COBOL existen en producción actualmente?',
      JSON.stringify(['10 millones', '1 mil millones', '800 mil millones', '1 billón']),
      '800 mil millones',
      'Se estima que hay más de 800 mil millones (800 billion) de líneas de COBOL en producción. Estas procesan trillones de dólares en transacciones financieras cada día.',
      3, 10);
  db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

module.exports = { getDb, initializeDatabase };
