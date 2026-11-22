// ── NOMBRES DE PACIENTES ───────────────────────────────────────────────
// Reglas para decidir si un texto es el nombre del paciente.
// Principio: es mejor NO guardar un nombre que guardar uno falso
// ("Le coordino", "Yo le llamo", "9102"...). Un nombre solo se acepta cuando:
//   a) el paciente lo dice con una frase explicita ("me llamo Ana", "soy Pedro Díaz"), o
//   b) Julia acaba de preguntarle el nombre y el paciente responde solo con un nombre.
// Ademas el texto debe pasar la validacion estricta (isValidPatientName).

function norm(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}

// 1) Si el texto COMPLETO es una de estas, no es un nombre.
var NAME_EXACT_BLACKLIST = [
  'julia','doctor','doctora','dr','dra','paciente','cliente','senor','senora',
  'gracias','hola','buenas','ok','okay','si','no','ya','bien','claro','listo','vale','perfecto',
  'entendido','correcto','gusto','cita','consulta','seguro','privado','usted','yo','amen',
  'bendiciones','saludos','dale','oki','oka','mmm','jaja','jajaja'
];

// 2) Si EMPIEZA con una de estas, no es un nombre (pronombres, verbos, saludos, particulas).
var NAME_FIRSTWORD_BLACKLIST = [
  'yo','tu','usted','ustedes','nosotros','el','ella','ellos','ellas','eso','esto','ese','esa',
  'le','les','lo','la','los','las','me','mi','mis','te','se','nos','un','una','unos','unas','al','del','de',
  'hola','buenas','buenos','buen','bueno','buena','gracias','perfecto','ok','okay','si','no','ya',
  'bien','claro','listo','vale','entendido','correcto','disculpe','disculpa','perdon','dale',
  'quiero','puedo','tengo','necesito','quisiera','deseo','busco','vengo','voy','estoy','seria','estaba',
  'donde','cuando','como','que','cual','cuanto','cuanta','porque','por','pues','entonces','y','o','pero',
  'para','con','sin','es','esta','son','fue','hay','era','sera','dr','dra','doctor','doctora','sr','sra',
  'paciente','cita','citas','consulta','horario','horarios','precio','precios','costo',
  'manana','hoy','ayer','tarde','noche','dia','luego','despues','ahora','ahorita','todavia','aun',
  'lunes','martes','miercoles','jueves','viernes','sabado','domingo',
  'gusto','coordino','cuento','favor','ayuda','informacion','llamo','llamar','llama','llamada',
  'aviso','escribo','paso','mando','envio','dios','amen','bendiciones','saludos','feliz','muchas','mucho'
];

// 3) Si CUALQUIER palabra es una de estas, no es un nombre.
//    OJO: aqui NO van 'de','la','los','las','del' porque aparecen en
//    nombres dominicanos reales (Juan de la Cruz, Ana de los Santos).
var NAME_ANYWORD_BLACKLIST = [
  'coordino','cuento','quiero','puedo','tengo','necesito','quisiera','gracias','hola',
  'cita','citas','consulta','horario','horarios','precio','precios','costo','seguro',
  'doctor','doctora','paciente','disculpe','disculpa','porque','cuanto',
  'yo','le','les','lo','me','te','se','nos','usted','ustedes',
  'llamo','llamar','llama','llamada','llamare','aviso','avisar','escribo','escribir','mando','envio',
  'voy','vengo','estoy','puede','podria','luego','despues','ahora','ahorita','manana','hoy','tarde',
  'dios','amen','bendiciones','saludos','buenos','buenas','dias','noches','gusto','favor','bien',
  'que','como','cuando','donde','pero','porque','para','con','sin','por','no','si','ya','muy','mas'
];

// Prefijos que indican que lo que sigue ES el nombre.
var NAME_PREFIXES = [
  /^me\s+llamo\s+/i, /^mi\s+nombre\s+es\s+/i, /^mi\s+nombre\s*:\s*/i, /^nombre\s*:\s*/i,
  /^yo\s+soy\s+/i, /^soy\s+/i, /^le\s+habla\s+/i, /^te\s+habla\s+/i, /^habla\s+/i
];

// Quita el prefijo ("soy", "me llamo", "mi nombre es"...) y dice si lo habia.
function splitNamePrefix(text) {
  var t = String(text || '').trim();
  for (var i = 0; i < NAME_PREFIXES.length; i++) {
    if (NAME_PREFIXES[i].test(t)) return { name: t.replace(NAME_PREFIXES[i], '').trim(), explicit: true };
  }
  return { name: t, explicit: false };
}
function stripNamePrefix(text) { return splitNamePrefix(text).name; }

function cleanName(text) {
  return stripNamePrefix(text).trim().replace(/[.,;:]+$/, '').replace(/\s+/g, ' ');
}

function isValidPatientName(name) {
  if (!name || typeof name !== 'string') return false;
  var trimmed = cleanName(name);
  if (trimmed.length < 3 || trimmed.length > 45) return false;
  if (/[0-9]/.test(trimmed)) return false;                                  // nunca numeros
  if (!/^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ\s'\-]+$/.test(trimmed)) return false;        // solo letras/espacio/guion/apostrofe

  var lower = norm(trimmed);
  if (NAME_EXACT_BLACKLIST.indexOf(lower) !== -1) return false;

  var words = lower.split(' ');
  if (words.length > 5) return false;                                       // una frase larga no es un nombre
  if (NAME_FIRSTWORD_BLACKLIST.indexOf(words[0]) !== -1) return false;
  for (var i = 0; i < words.length; i++) {
    if (NAME_ANYWORD_BLACKLIST.indexOf(words[i]) !== -1) return false;
  }
  // Debe existir al menos una palabra "real" de 3+ letras
  if (!words.some(function(x) { return x.length >= 3; })) return false;
  return true;
}

// "ana de los santos" -> "Ana de los Santos"
function formatName(name) {
  var minus = ['de', 'del', 'la', 'las', 'los', 'y'];
  return cleanName(name).split(' ').map(function(w, i) {
    var lw = w.toLowerCase();
    if (i > 0 && minus.indexOf(lw) !== -1) return lw;
    return lw.charAt(0).toUpperCase() + lw.slice(1);
  }).join(' ');
}

// ¿Julia le pregunto el nombre en este mensaje?
function askedForName(assistantText) {
  var t = norm(assistantText);
  return /(tu|su)\s+nombre|nombre\s+(completo|del paciente)|como\s+(te|se)\s+llama|con\s+quien\s+tengo\s+el\s+gusto|a\s+nombre\s+de\s+quien|me\s+(dices|dice|indicas|indica|regalas|regala|compartes|comparte)\s+(tu|su)\s+nombre/.test(t);
}

// Nombre a partir de lo que escribio el paciente.
// prevAssistantText = lo ultimo que Julia dijo ANTES de ese mensaje del paciente.
function nameFromUserMessage(userText, prevAssistantText) {
  var t = String(userText || '').trim();
  if (!t || /[?¿!¡]/.test(t)) return null;
  var p = splitNamePrefix(t);
  if (!p.explicit && !askedForName(prevAssistantText)) return null;        // sin frase explicita ni pregunta de Julia: no adivinar
  if (!isValidPatientName(p.name)) return null;
  return formatName(p.name);
}

// Nombre a partir de la respuesta de Julia ("Mucho gusto, Ana").
// Solo se acepta si ese nombre aparece tambien en algo que escribio el paciente,
// para no guardar nunca un nombre que Julia haya supuesto.
function nameFromJuliaReply(reply, userTexts) {
  var m = String(reply || '').match(/(?:gusto|gracias|hola|bienvenid[oa]),?\s+([A-ZÁÉÍÓÚÑ][a-záéíóúñ]+(?:\s+[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+)?)/);
  if (!m) return null;
  var cand = m[1].trim();
  if (!isValidPatientName(cand)) return null;
  var first = norm(cand.split(' ')[0]);
  var dicho = (userTexts || []).some(function(u) {
    return (' ' + norm(u).replace(/[^a-zñ\s]/g, ' ') + ' ').indexOf(' ' + first + ' ') !== -1;
  });
  return dicho ? formatName(cand) : null;
}

module.exports = {
  isValidPatientName: isValidPatientName,
  stripNamePrefix: stripNamePrefix,
  formatName: formatName,
  askedForName: askedForName,
  nameFromUserMessage: nameFromUserMessage,
  nameFromJuliaReply: nameFromJuliaReply
};
