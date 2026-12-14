//[CUBO] Parámetros configurables del sistema de cubos sólidos pseudo-3D
const CONFIG_CUBO = 
{
  altoTapa: 0.35,
  inclinacionLateral: 8,
  brilloTapa: 0.22,
  oscuridadLateral: 0.22,
  alphaSombra: 55,
  grosorSombra: 5,
  colorHorizonte: [10, 12, 24]
};

/*Móvil: constantes ajustables (valores en píxeles de pantalla, se pasan a 
coordenadas de canvas con el factor de escala). No afectan el escritorio*/
//Móvil: la velocidad se expresa como proporción del ancho del canvas por segundo.
let MIRA_RADIO_PANTALLA = 28;
let MIRA_TAMANO_PANTALLA = 28;
let MIRA_ESPERA_RAFAGA_MS = 150;

//Háptica: patrones en ms y prioridad (la más alta cancela a la más baja)
const CONFIG_HAPTICA = 
{
  ui: { patron: [8], esperaMinMs: 80, prioridad: 1 },
  desvio: { patron: [10], esperaMinMs: 100, prioridad: 2 },
  plataforma: { patron: [40, 30, 40], esperaMinMs: 150, prioridad: 3 },
  personaje: { patron: [120, 40, 200], esperaMinMs: 0, prioridad: 4 }
};
let CLAVE_VIBRACION = "umbral_vibracion";
let vibracionActiva = true;
let hapticaTipoActivo = "";
let hapticaFinMs = 0;
let hapticaUltimaMs = {};
let vibracionBotonX = 0;
let vibracionBotonY = 0;
const TEXTO_NOTA_VIBRACION = "No funciona en iOS ni en Firefox para Android.";
const PISTA_VIBRACION_ENCENDER = "(toca el ícono para activarla)";
const PISTA_VIBRACION_APAGAR = "(toca el ícono para desactivarla)";

//Móvil: estado de pads y punteros (no se usa en escritorio)*/
let padPasoUsado = false;
let idPunteroMira = -1;
let miraPresionada = false;
let miraArrastrada = false;
let millisInicioMira = 0;
let aimX = 640;
let aimY = 360;

//[CUBO] Capa gráfica cacheada (p5.Graphics) para pre-renderizar los cubos con cero costo por frame
let bufferPlataforma;

//[AUDIO] Parámetros acústicos y de telecomunicaciones por celda
const AUDIO_CONFIG = 
{
  tiempoAtaque: 0.15,
  colaRojo: 1.5,
  colaGris: 1.0,
  colaVerde: 0.5,
  exponenteGradacion: 1.5,

  //Gris (Lunar): banda limitada tipo radio distante
  grisHpSuave: 300,
  grisHpExtremo: 1200,
  grisLpSuave: 6000,
  grisLpExtremo: 2500,
  compensacionVolumenGris: 1.5, // Compensa la atenuación del filtro pasabanda lunar para igualar el volumen de verde y rojo
  topeGananciaGris: 4,
  umbralMedicionGris: 0.0001,

  //Roja (Marte): sonido apagado y grave con estática
  rojoLpSuave: 2500,
  rojoLpExtremo: 400,
  rojoEstaticaSuave: 0.02,
  rojoEstaticaExtremo: 0.15,

  //Verde (Tierra): sin filtros (audio limpio)
  limpioHp: 10,
  limpioLp: 22000
};

//Filtros p5.Filter para procesar la música del juego
let filtroPasaAltos;
let filtroPasaBajos;
let gananciaMusica;
let nivelMusicaSinFiltro;
let nivelMusicaFiltrada;
let compensacionGrisActual = 1;

//Pesos de transición suave entre celdas (entrada ~150 ms / colas de salida)
let pesoGris = 0;
let pesoRojo = 0;
let pesoVerde = 1;

let O2W_MAX = 90;

//interpolación en escala logarítmica para frecuencias de audio
function lerpLog(fMin_, fMax_, t_) 
{
  let factor = constrain(t_, 0, 1);
  return fMin_ * Math.pow(fMax_ / fMin_, factor);
}

//[AUDIO] Parámetros de síntesis crítica para O2/W bajo (sin archivos)
const CONFIG_AUDIO_SINTESIS = 
{
  umbralO2WCritico: 45,       // Se activan solo por debajo de este valor (de 90)

  // Astronauta en Gris: respiración (ruido filtrado + envelope)
  respiracionFreqFiltro: 750, // Frecuencia central del filtro de aire
  respiracionResFiltro: 2.5,  // Resonancia del casco cerrado
  intervaloRespiracionMax: 3.2, // Segundos entre respiraciones con O2/W moderado
  intervaloRespiracionMin: 7.0, // Segundos entre respiraciones con O2/W casi vacío (más espaciadas)
  volumenRespiracionMax: 0.28,  // Volumen perceptible de la respiración
  volumenRespiracionMin: 0.12,  // Volumen mínimo con O2/W bajo

  // Astronauta en Gris al llegar a 0 de O2/W: última exhalación que se desploma
  exhalacionDuracion: 1.2,    // Duración total en segundos (~1.2 s)
  exhalacionAtaque: 0.08,     // Ataque corto en segundos
  exhalacionDecay: 0.32,      // Caída inicial en segundos
  exhalacionSustain: 0.20,    // Nivel intermedio de sostenido (proporción)
  exhalacionRelease: 1.12,    // Caída lenta final en segundos
  exhalacionVolumen: 0.36,    // Volumen de la exhalación final, claramente perceptible sobre la música
  exhalacionFreqInicio: 600,  // Corte inicial del pasabanda (~600 Hz)
  exhalacionFreqFin: 150,     // Corte final del pasabanda al desplomarse (~150 Hz)

  // Rover en Rojo: zumbido sierra ~50-60 Hz
  roverZumbidoFreqBase: 58,   // Hz base del zumbido
  roverZumbidoFreqMin: 44,    // Hz cuando el O2/W cae
  roverZumbidoVolMax: 0.16,   // Volumen máximo
  roverZumbidoVolMin: 0.03,   // Decae a medida que cae el O2/W

  // Rover en Rojo al llegar a 0: pitido comunicación perdida (~1200 Hz)
  roverPitidoFreq: 1200,      // Hz del pitido senoidal
  roverPitidoVol: 0.25,       // Volumen del pitido
  roverPitidoDuracion: 0.35   // Duración en segundos
};

// Generadores sintetizados p5.sound
let ruidoRespiracion;
let filtroRespiracion;
let envRespiracion;
let oscZumbidoRover;
let oscPitidoRover;

// Variables de estado de la síntesis
let sintesisAudioIniciada = false;
let tiempoUltimaRespiracion = 0;
let duracionCicloRespiracionActual = 3.5;
let pitidoRoverEmitido = false;
let respiracionMuerteEmitida = false;
let timeoutsSintesis = [];

/*Tipos de bloque de la plataforma, no hay bloque dado que no se puede pisar ni hay 
superficie ahí (define el "hueco" de la pirámide y los bordes de cada fila)*/
let TIPO_VACIO = 0; 
let TIPO_ROJO = 1;
let TIPO_VERDE = 2;
let TIPO_GRIS_CLARO = 3;
let TIPO_GRIS_OSCURO = 4;

//Estados de pantalla (identificadores de la máquina de estados)
let ESTADO_MENU = 0;
let ESTADO_INSTRUCCIONES = 1;
let ESTADO_CREDITOS = 2;
let ESTADO_JUEGO = 3;
let ESTADO_PUNTAJES = 4;
let ESTADO_PERFIL = 5;

//clave con la que se guardan los puntajes recientes en localStorage
let CLAVE_PUNTAJES = "umbral_puntajesRecientes";
//claves para los perfiles y el último perfil seleccionado en localStorage
let CLAVE_PERFILES = "umbral_perfiles";
let CLAVE_ULTIMO_PERFIL = "umbral_ultimoPerfil";

//control de modales HTML (perfiles y fin de partida)
let idPerfilEnEdicion = "";
let idPerfilAEliminar = "";
let frameCierreModal = -100;
const EDAD_MINIMA = 7;
const EDAD_MAXIMA = 122;

//recorte reutilizable del ícono de moneda y cache de su versión para HTML
const MONEDA_RECORTE = { x: 258, y: 8, w: 564, h: 569 };
let urlIconoMoneda = "";

//resaltado o aviso en PUNTAJES tras confirmar el fin de partida
let idPerfilDestacadoPuntajes = "";
let mejorPuntajeDestacado = 0;
let mostrarAvisoFueraTop3 = false;

//Objeto principal del juego
let juego;

//Referencia al canvas, para poder pedirle pantalla completa a él y no a toda la página
let lienzo;

//Variables para cargar los archivos:
let musica, interceptar, meteorito, muerteSer, fuenteBoton, fuenteCuadro, alertaIcono, astroIcono, 
meteoritoIcono, musicaEncenderIcono, musicaApagarIcono, pantallaCompletaIcono, pantallaIncompletaIcono, 
relojIcono, saludIcono, miraIcono, monedaIcono, aurisIcono, hapticaEncenderIcono, hapticaApagarIcono;

//recompensa en moneda (ASTRO$) según el puesto obtenido: primero, segundo y tercero
let RECOMPENSAS_PUESTO = [100, 60, 30];

//estrellas del fondo procedural, generadas una sola vez en setup()
let estrellas = [];


//control para evitar saturar el motor de audio con impactos de meteoritos casi simultáneos
let frameUltimoSonidoMeteorito = -10;

//control para el efecto de interferencia en la música cuando el astronauta está atrapado
let interferenciaActiva = false;
let frameUltimoCorteInterferencia = 0;
/*duración (en frames) del tramo actual de la interferencia, se sortea una sola vez por tramo 
para que los cortes sean irregulares como en una señal real y no un ritmo acelerado*/
let duracionTramoInterferencia = 10;
//ruido de estática que se mezcla con la música durante la interferencia
let ruidoInterferencia;
let ruidoActivo = false;
/*volumen de la estática del tramo actual y control de sus pequeños cortes: dentro de cada tramo 
la estática aparece en ráfagas breves de duración irregular, separadas por pequeños silencios*/
let volumenEstatica = 0;
let frameUltimoCorteEstatica = 0;
let duracionCorteEstatica = 0;
//volumen de la música según la pantalla: 0.24 en menús y 0.22 en el juego (debajo de los efectos)
let volumenMusica = 0.22;

//posición de la mira (sigue al mouse directamente)
let miraX = 640;
let miraY = 360;

//control para el efecto visual del disparo
let disparoX = 0;
let disparoY = 0;
let frameDisparo = 0;

/*Control de teclado propio (no depende de keyIsDown de p5): se registra en fase de
captura sobre window, así el preventDefault llega antes que cualquier otro manejador
de la página que pudiera estar comiéndose el evento.*/
let teclaIzquierdaPresionada = false;
let teclaDerechaPresionada = false;
let teclaArribaPresionada = false;
let teclaAbajoPresionada = false;

let flechaIzquierdaPresionada = false;
let wasdIzquierdaPresionada = false;
let flechaDerechaPresionada = false;
let wasdDerechaPresionada = false;
let flechaArribaPresionada = false;
let wasdArribaPresionada = false;
let flechaAbajoPresionada = false;
let wasdAbajoPresionada = false;

window.addEventListener("keydown", function(evento_) 
{
  if (typeof getAudioContext == "function" && getAudioContext().state != "running") 
  {
    getAudioContext().resume();
  }
  iniciarSintesisAudio();

  let etiquetaActiva = document.activeElement ? document.activeElement.tagName : "";
  if (hayModalAbierto() == true || etiquetaActiva == "INPUT" || etiquetaActiva == "SELECT" || 
  etiquetaActiva == "TEXTAREA") 
  {
    return;
  }

  if (evento_.code == "ArrowLeft" || evento_.code == "ArrowRight" || evento_.code == "ArrowUp" ||
  evento_.code == "ArrowDown" || evento_.code == "KeyW" || evento_.code == "KeyA" ||
  evento_.code == "KeyS" || evento_.code == "KeyD")
  {
    evento_.preventDefault();
  }
  if (evento_.code == "ArrowLeft")
  {
    flechaIzquierdaPresionada = true;
  }
  if (evento_.code == "KeyA")
  {
    wasdIzquierdaPresionada = true;
  }
  teclaIzquierdaPresionada = flechaIzquierdaPresionada || wasdIzquierdaPresionada;
  if (evento_.code == "ArrowRight")
  {
    flechaDerechaPresionada = true;
  }
  if (evento_.code == "KeyD")
  {
    wasdDerechaPresionada = true;
  }
  teclaDerechaPresionada = flechaDerechaPresionada || wasdDerechaPresionada;
  if (evento_.code == "ArrowUp")
  {
    flechaArribaPresionada = true;
  }
  if (evento_.code == "KeyW")
  {
    wasdArribaPresionada = true;
  }
  teclaArribaPresionada = flechaArribaPresionada || wasdArribaPresionada;
  if (evento_.code == "ArrowDown")
  {
    flechaAbajoPresionada = true;
  }
  if (evento_.code == "KeyS")
  {
    wasdAbajoPresionada = true;
  }
  teclaAbajoPresionada = flechaAbajoPresionada || wasdAbajoPresionada;
}, true);


window.addEventListener("keyup", function(evento_) 
{
  let etiquetaActiva = document.activeElement ? document.activeElement.tagName : "";
  if (hayModalAbierto() == true || etiquetaActiva == "INPUT" || etiquetaActiva == "SELECT" || 
  etiquetaActiva == "TEXTAREA") 
  {
    return;
  }

  if (evento_.code == "ArrowLeft" || evento_.code == "ArrowRight" || evento_.code == "ArrowUp" ||
  evento_.code == "ArrowDown" || evento_.code == "KeyW" || evento_.code == "KeyA" ||
  evento_.code == "KeyS" || evento_.code == "KeyD")
  {
    evento_.preventDefault();
  }
  if (evento_.code == "ArrowLeft")
  {
    flechaIzquierdaPresionada = false;
  }
  if (evento_.code == "KeyA")
  {
    wasdIzquierdaPresionada = false;
  }
  teclaIzquierdaPresionada = flechaIzquierdaPresionada || wasdIzquierdaPresionada;
  if (evento_.code == "ArrowRight")
  {
    flechaDerechaPresionada = false;
  }
  if (evento_.code == "KeyD")
  {
    wasdDerechaPresionada = false;
  }
  teclaDerechaPresionada = flechaDerechaPresionada || wasdDerechaPresionada;
  if (evento_.code == "ArrowUp")
  {
    flechaArribaPresionada = false;
  }
  if (evento_.code == "KeyW")
  {
    wasdArribaPresionada = false;
  }
  teclaArribaPresionada = flechaArribaPresionada || wasdArribaPresionada;
  if (evento_.code == "ArrowDown")
  {
    flechaAbajoPresionada = false;
  }
  if (evento_.code == "KeyS")
  {
    wasdAbajoPresionada = false;
  }
  teclaAbajoPresionada = flechaAbajoPresionada || wasdAbajoPresionada;
}, true);

/*si la ventana pierde el foco (por ejemplo con Alt+Tab), se liberan las teclas para 
que el personaje no quede moviéndose solo y se suspende el audio para evitar buffer underruns*/
window.addEventListener("blur", function() 
{
  teclaIzquierdaPresionada = false;
  teclaDerechaPresionada = false;
  teclaArribaPresionada = false;
  teclaAbajoPresionada = false;

  flechaIzquierdaPresionada = false;
  wasdIzquierdaPresionada = false;
  flechaDerechaPresionada = false;
  wasdDerechaPresionada = false;
  flechaArribaPresionada = false;
  wasdArribaPresionada = false;
  flechaAbajoPresionada = false;
  wasdAbajoPresionada = false;
  actualizarOrientacionMovil();

  if (typeof getAudioContext == "function" && getAudioContext().state == "running") 
  {
    getAudioContext().suspend();
  }
});

/*si el navegador suspende el audio al cambiar de pestaña o salir de pantalla completa, 
se reanuda automáticamente al volver a la ventana con el búfer limpio*/
window.addEventListener("focus", function() 
{
  if (typeof getAudioContext == "function" && getAudioContext().state != "running") 
  {
    getAudioContext().resume();
  }
  iniciarSintesisAudio();
});

document.addEventListener("visibilitychange", function() 
{
  if (document.visibilityState == "visible") 
  {
    if (typeof getAudioContext == "function" && getAudioContext().state != "running") 
    {
      getAudioContext().resume();
    }
  } 
  else 
  {
    if (typeof getAudioContext == "function" && getAudioContext().state == "running") 
    {
      getAudioContext().suspend();
    }
  }
});

/*si se sale o entra de pantalla completa (sea por nuestro botón, ESC o el navegador),
el canvas sincroniza su tamaño y se asegura de que el audio siga activo*/
document.addEventListener("fullscreenchange", function() 
{
  if (esTelefonoHorizontal() == false && esTelefonoVertical() == false) 
  {
    if (document.fullscreenElement == null) 
    {
      lienzo.elt.style.width = "";
      lienzo.elt.style.height = "";
    } 
    else 
    {
      lienzo.elt.style.width = "100vw";
      lienzo.elt.style.height = "100vh";
    }
  }

  actualizarOrientacionMovil();
  if (typeof getAudioContext == "function" && getAudioContext().state != "running") 
  {
    getAudioContext().resume();
  }
  iniciarSintesisAudio();
});

function preload() 
{
  musica = loadSound("assets/musica.mp3");
  interceptar = loadSound("assets/desviar-meteorito.mp3");
  meteorito = loadSound("assets/crater-bloque.mp3");
  muerteSer = loadSound("assets/meteorito-muerte.mp3");

  fuenteBoton = loadFont("assets/Montserrat-Medium.ttf");
  fuenteCuadro = loadFont("assets/Montserrat-Regular.ttf");

  alertaIcono = loadImage("assets/alerta.png", "Ícono de un triángulo con signo de exclamación");
  astroIcono = loadImage("assets/movimiento.png", "Ícono del movimiento con flechas en 4 direcciones");
  meteoritoIcono = loadImage("assets/meteorito.png", "Ícono de un asteroide simple");
  musicaEncenderIcono = loadImage("assets/musica-encender.png", "Ícono de una nota musical");
  musicaApagarIcono = loadImage("assets/musica-apagar.png", "Ícono de una nota musical tachada");
  pantallaCompletaIcono = loadImage("assets/pantalla-completa.png", "Ícono de 4 flechas apuntando hacia el exterior");
  pantallaIncompletaIcono = loadImage("assets/pantalla-incompleta.png", "Ícono de 4 flechas apuntando hacia el interior");
  relojIcono = loadImage("assets/reloj.png", "Ícono de un reloj con botón superior");
  saludIcono = loadImage("assets/salud.png", "Ícono de un círculo con un signo más");
  miraIcono = loadImage("assets/telescopio.png", "Ícono de un telescopio con vista lateral");
  monedaIcono = loadImage("assets/moneda.png", "Ícono de una moneda de astros");
  aurisIcono = loadImage("assets/auris.png", "Ícono de unos auriculares");
  hapticaEncenderIcono = loadImage("assets/vibracion-encender.png", "Ícono de vibración activada");
  hapticaApagarIcono = loadImage("assets/vibracion-apagar.png", "Ícono de vibración desactivada");
}

function setup() 
{
  lienzo = createCanvas(1280, 720).parent('contenedorCanva');
  aplicarPixelDensityMovil();
  noCursor();

  inicializarColoresBloques();
  inicializarColoresBotones();
  inicializarInstrucciones();
  inicializarHaptica();
  limpiarPuntajesViejos();
  generarEstrellas();
  generarNebulosas();
  generarViñeta();
  crearBufferNebulosa();
  crearBufferEstrellas();
  redibujarNebulosa();
  redibujarEstrellas();

  //[CUBO] Inicializa la capa gráfica cacheada de la plataforma de cubos
  crearBufferPlataforma();

  aplicarPixelDensityMovil();
  inicializarMovil();
  inicializarModales();

  outputVolume(0.7);
  musica.setLoop(true);
  musica.amp(0.22);
  meteorito.amp(1.5);
  interceptar.amp(2.4);
  muerteSer.amp(0.6);

  /*ruido blanco (estática de señal de radio) que queda sonando en volumen 0 desde el inicio, así 
  solo se le cambia el volumen durante la interferencia y no se crean nodos nuevos cada vez*/
  ruidoInterferencia = new p5.Noise("white");
  ruidoInterferencia.amp(0);
  ruidoInterferencia.start();

  //filtros acústicos de telecomunicaciones para la música
  filtroPasaAltos = new p5.HighPass();
  filtroPasaBajos = new p5.LowPass();
  filtroPasaAltos.freq(AUDIO_CONFIG.limpioHp);
  filtroPasaBajos.freq(AUDIO_CONFIG.limpioLp);

  musica.disconnect();
  musica.connect(filtroPasaAltos);
  filtroPasaAltos.disconnect();
  filtroPasaAltos.connect(filtroPasaBajos);

  //compensación final solo de la música, después de los filtros
  gananciaMusica = new p5.Gain();
  gananciaMusica.input.gain.value = 1;
  gananciaMusica.amp(1);
  filtroPasaBajos.disconnect();
  filtroPasaBajos.connect(gananciaMusica);
  gananciaMusica.connect();

  //medición silenciosa de la música antes y después de los filtros, sin incluir otros efectos
  nivelMusicaSinFiltro = new p5.Amplitude();
  nivelMusicaSinFiltro.setInput(musica);
  nivelMusicaFiltrada = new p5.Amplitude();
  nivelMusicaFiltrada.setInput(filtroPasaBajos);

  //[SÍNTESIS] Inicialización de generadores para sonidos de O2/W crítico (sin archivos)
  ruidoRespiracion = new p5.Noise("pink");
  filtroRespiracion = new p5.BandPass();
  filtroRespiracion.freq(CONFIG_AUDIO_SINTESIS.respiracionFreqFiltro);
  filtroRespiracion.res(CONFIG_AUDIO_SINTESIS.respiracionResFiltro);
  ruidoRespiracion.disconnect();
  ruidoRespiracion.connect(filtroRespiracion);
  ruidoRespiracion.amp(0);
  ruidoRespiracion.start();

  envRespiracion = new p5.Envelope();

  oscZumbidoRover = new p5.Oscillator("sawtooth");
  oscZumbidoRover.freq(CONFIG_AUDIO_SINTESIS.roverZumbidoFreqBase);
  oscZumbidoRover.amp(0);
  oscZumbidoRover.start();

  oscPitidoRover = new p5.Oscillator("sine");
  oscPitidoRover.freq(CONFIG_AUDIO_SINTESIS.roverPitidoFreq);
  oscPitidoRover.amp(0);
  oscPitidoRover.start();

  juego = new Juego();

  //[CUBO] Pre-renderiza la plataforma de cubos en la capa cacheada
  generarPlataformaCubo();
}

/*reproduce un efecto de sonido usando su mismo buffer y su misma salida (volumen y paneo 
de amp() y pan() se mantienen): play() de p5.sound crea un nodo interno nuevo en cada 
llamado que nunca se libera, y tras muchas reproducciones el audio se entrecorta y se silencia*/
function reproducirSonido(sonido, factorVolumen = 1) 
{
  let contexto = getAudioContext();
  let fuente = contexto.createBufferSource();
  fuente.buffer = sonido.buffer;

  /*cada reproducción pasa por su propia ganancia, así un sonido lejano no le baja el 
  volumen a otro cercano que esté sonando al mismo tiempo*/
  let ganancia = contexto.createGain();
  ganancia.gain.value = factorVolumen;
  fuente.connect(ganancia);
  ganancia.connect(sonido.output);
  fuente.onended = function () 
  {
    ganancia.disconnect();
  };
  fuente.start();
}

/*volumen según la distancia al astronauta: al lado suena al nivel actual (1) y se va 
atenuando hasta un mínimo audible (0.3) a partir de los 700 px de distancia*/
function factorVolumenPorDistancia(x_, y_, juego_) 
{
  let astronauta = juego_.astronauta;
  let distancia = dist(x_, y_, astronauta.x, astronauta.y);
  return constrain(map(distancia, 0, 700, 1, 0.3), 0.3, 1);
}

/*viñeta: degradé radial real generado una sola vez (vía drawingContext, el 
contexto 2D nativo del canvas), que oscurece las esquinas como en una foto astronómica*/
let gradienteViñeta;

function generarViñeta() 
{
  gradienteViñeta = drawingContext.createRadialGradient(width / 2, height / 2, height * 0.32, 
  width / 2, height / 2, height * 0.85);
  gradienteViñeta.addColorStop(0, "rgba(0, 0, 0, 0)");
  gradienteViñeta.addColorStop(1, "rgba(0, 0, 0, 0.55)");
}

function dibujarViñeta() 
{
  drawingContext.fillStyle = gradienteViñeta;
  drawingContext.fillRect(0, 0, width, height);
}

/*genera las estrellas del fondo una sola vez: cuatro capas (polvo, lejana, media, cercana) con 
distinto tamaño y brillo, para reforzar la sensación de profundidad. Se generan un poco más 
allá de los bordes del canvas (por eso el -40/+40) para que la deriva automática (ver 
dibujarEstrellas) nunca deje ver un borde vacío*/
function generarEstrellas() 
{
  /*capa de polvo: muchísimas estrellas diminutas y muy tenues, para la densidad de fondo que se 
  ve en fotos reales (sin esto, el cielo queda con muy pocas luces). Bajada de 900 a 450: sigue 
  dando densidad de fondo pero son 450 ellipse() menos por frame*/
  for (let i = 0; i < 450; i = i + 1) 
  {
    let rRojo = floor(random(210, 255));
    let rVerde = floor(random(210, 255));
    let rAzul = floor(random(225, 255));

    estrellas.push
    ({
      x: random(-40, width + 40),
      y: random(-40, height + 40),
      radio: random(0.3, 0.7),
      fase: random(0, TWO_PI),
      velocidad: random(0.015, 0.04),
      brilloMin: random(6, 18),
      brilloMax: random(35, 65),
      colorEstilo: "rgb(" + rRojo + "," + rVerde + "," + rAzul + ")",
      capa: "polvo"
    });
  }

  for (let i = 0; i < 320; i = i + 1) 
  {
    let rRojo = floor(random(210, 255));
    let rVerde = floor(random(210, 255));
    let rAzul = floor(random(225, 255));

    estrellas.push
    ({
      x: random(-40, width + 40),
      y: random(-40, height + 40),
      radio: random(0.6, 1.3),
      fase: random(0, TWO_PI),
      velocidad: random(0.02, 0.05),
      brilloMin: random(15, 45),
      brilloMax: random(90, 150),
      colorEstilo: "rgb(" + rRojo + "," + rVerde + "," + rAzul + ")",
      capa: "lejana"
    });
  }

  for (let i = 0; i < 110; i = i + 1) 
  {
    let rRojo = floor(random(210, 255));
    let rVerde = floor(random(210, 255));
    let rAzul = floor(random(225, 255));

    estrellas.push
    ({
      x: random(-40, width + 40),
      y: random(-40, height + 40),
      radio: random(1.2, 2.0),
      fase: random(0, TWO_PI),
      velocidad: random(0.025, 0.06),
      brilloMin: random(50, 90),
      brilloMax: random(160, 210),
      colorEstilo: "rgb(" + rRojo + "," + rVerde + "," + rAzul + ")",
      capa: "media"
    });
  }

  /*muy pocas estrellas "cercanas", y de esas, solo un puñado bastante más brillante que el resto. 
  Las "destacadas" son directamente más brillantes y más grandes.*/
  for (let i = 0; i < 35; i = i + 1) 
  {
    let esDestacada = random(0, 1) < 0.2;
    let rRojo = floor(random(215, 255));
    let rVerde = floor(random(215, 255));
    let rAzul = floor(random(230, 255));

    estrellas.push
    ({
      x: random(-40, width + 40),
      y: random(-40, height + 40),
      radio: esDestacada ? random(2.2, 3.0) : random(1.4, 2.0),
      fase: random(0, TWO_PI),
      velocidad: random(0.02, 0.045),
      brilloMin: esDestacada ? random(80, 110) : random(40, 70),
      brilloMax: esDestacada ? random(235, 255) : random(150, 190),
      colorEstilo: "rgb(" + rRojo + "," + rVerde + "," + rAzul + ")",
      destacada: esDestacada,
      capa: "cercana"
    });
  }
}

//fondo procedural: cielo, nebulosa grisácea, estrellas titilando y viñeta.
function dibujarFondo() 
{
  background(4, 4, 12);
  actualizarBufferNebulosaSiCorresponde();
  image(bufferNebulosa, 0, 0, width, height);
  actualizarBufferEstrellasSiCorresponde();
  image(bufferEstrellas, 0, 0, width, height);
  dibujarViñeta();
}

/*buffer aparte para las estrellas, mismo criterio que el de la nebulosa: se recalculan y 
repintan sus ~915 círculos de forma intercalada con la nebulosa para no sobrecargar ningún frame. 
La deriva más rápida es de 0.07 px/frame (capa "cercana"), así que en 4 frames se mueven 
como mucho ~0.28px — imperceptible — y el brillo se sigue viendo fluido*/
let bufferEstrellas;

function crearBufferEstrellas() 
{
  bufferEstrellas = createGraphics(width, height);
}

function actualizarBufferEstrellasSiCorresponde() 
{
  /*se actualiza en frames pares no divisibles por 4 (2, 6, 10...) para intercalarse 
  exactamente con la nebulosa (0, 4, 8...) y nunca coincidir en el mismo frame*/
  if (frameCount % 4 != 2) 
  {
    return;
  }

  redibujarEstrellas();
}

function redibujarEstrellas() 
{
  bufferEstrellas.clear();

  let contexto = bufferEstrellas.drawingContext;

  for (let i = 0; i < estrellas.length; i = i + 1) 
  {
    let e = estrellas[i];
    let brillo = map(sin(frameCount * e.velocidad + e.fase), -1, 1, e.brilloMin, e.brilloMax);
    let radioActual = e.radio * map(brillo, e.brilloMin, e.brilloMax, 0.75, 1.25);

    /*deriva automática y constante por capa: las cercanas se corren más rápido que las lejanas, 
    dando la sensación de estar atravesando el espacio (parallax). El módulo con "width + 80" 
    hace que, al salir por un borde, la estrella reaparezca del otro lado sin que se note el salto*/
    let derivaCapa = 0.006;
    if (e.capa == "lejana") 
    {
      derivaCapa = 0.015;
    }
    if (e.capa == "media") 
    {
      derivaCapa = 0.035;
    }
    if (e.capa == "cercana") 
    {
      derivaCapa = 0.07;
    }

    let x = ((e.x + frameCount * derivaCapa + 40) % (width + 80)) - 40;

    contexto.fillStyle = e.colorEstilo;
    contexto.globalAlpha = brillo / 255;
    contexto.beginPath();
    contexto.arc(x, e.y, radioActual, 0, TWO_PI);
    contexto.fill();
  }

  contexto.globalAlpha = 1;
}

/*nebulosa: varios cúmulos de partículas grises superpuestas con mezcla aditiva, como una 
nube tenue vista a ojo desde un telescopio (no una forma geométrica lisa)*/
let nebulosas = [];

/*vetas de polvo oscuras que se dibujan encima de la nebulosa, sin mezcla aditiva, para que la 
nube no quede como una mancha de color pareja*/
let filamentos = [];

function generarNebulosas() 
{
  /*todos los cúmulos son grises neutros (rojo, verde y azul iguales): la nebulosa no debe 
  competir con los colores del juego y se ve como la percibe el ojo humano desde un telescopio*/

  /*cada cúmulo mezcla grises oscuros y grises claros, así la nube tiene zonas más densas y 
  luminosas junto a zonas apagadas en vez de un gris medio parejo*/

  //cúmulo lejano: grande, difuso, cubre buena parte del cielo, mayoría de grises oscuros
  nebulosas.push(crearCumulo(360, 220, 560, 65, 
  [color(46, 46, 46), color(58, 58, 58), color(150, 150, 150), color(52, 52, 52)], 0.16, 0.0025));

  //cúmulo cercano: más chico y más denso, mezcla pareja de oscuros y claros
  nebulosas.push(crearCumulo(820, 260, 340, 36, 
  [color(60, 60, 60), color(176, 176, 176), color(70, 70, 70), color(190, 190, 190)], 0.32, 0.004));

  //tercer cúmulo, más chico y con más grises claros, para reforzar la profundidad
  nebulosas.push(crearCumulo(980, 400, 200, 20, 
  [color(200, 200, 200), color(66, 66, 66), color(184, 184, 184)], 0.4, 0.006));

  /*dos cúmulos más, del lado izquierdo y arriba a la derecha, para que la nebulosa cubra 
  bastante más cielo y no se sienta concentrada en un solo sector*/
  nebulosas.push(crearCumulo(150, 520, 320, 29, 
  [color(48, 48, 48), color(160, 160, 160), color(56, 56, 56)], 0.2, 0.003));

  nebulosas.push(crearCumulo(1100, 140, 280, 26, 
  [color(170, 170, 170), color(54, 54, 54), color(64, 64, 64)], 0.24, 0.0035));

  filamentos.push(crearFilamento(430, 260, 260, 40, 0.35, 0.0008));
  filamentos.push(crearFilamento(860, 300, 180, 26, -0.5, 0.0012));
}

/*crea un cúmulo: un grupo de partículas dispersas alrededor de un centro, con más densidad 
hacia el medio (usando el promedio de tres random() para acercarse a una distribución normal)*/
function crearCumulo(cx_, cy_, radioZona_, cantidad_, colores_, alfaBase_, velocidadDrift_) 
{
  let particulas = [];

  for (let i = 0; i < cantidad_; i = i + 1) 
  {
    let angulo = random(0, TWO_PI);
    let distNormal = (random(0, 1) + random(0, 1) + random(0, 1)) / 3;
    let dist = distNormal * radioZona_;
    /*se elige el color de la paleta y se descomponen sus canales una sola vez acá (no en 
    cada frame)*/
    let colorElegido = colores_[floor(random(0, colores_.length))];
    let rRojo = floor(red(colorElegido));
    let rVerde = floor(green(colorElegido));
    let rAzul = floor(blue(colorElegido));

    particulas.push
    ({
      dx: cos(angulo) * dist,
      dy: sin(angulo) * dist * 0.55,
      radio: random(40, 110) * (1 - dist / radioZona_ * 0.4),
      colorEstilo: "rgb(" + rRojo + "," + rVerde + "," + rAzul + ")",
      fase: random(0, TWO_PI),
      velocidadPulso: random(0.003, 0.008)
    });
  }

  return { cx: cx_, cy: cy_, particulas: particulas, alfaBase: alfaBase_, 
  velocidadDrift: velocidadDrift_, fase: random(0, 1000) };
}

/*crea un filamento oscuro: partículas casi negras repartidas en una franja angosta y alargada 
(largo_ x ancho_), rotada según angulo_ (en radianes), para simular una veta de polvo real. 
velocidadDrift_ le da la misma deriva orgánica y automática que tienen los cúmulos de nebulosa*/
function crearFilamento(cx_, cy_, largo_, ancho_, angulo_, velocidadDrift_) 
{
  let particulas = [];

  for (let i = 0; i < 50; i = i + 1) 
  {
    let a1 = random(-largo_ / 2, largo_ / 2);
    let a2 = random(-ancho_ / 2, ancho_ / 2) * ((random(0, 1) + random(0, 1)) / 2);

    particulas.push({
      dx: cos(angulo_) * a1 - sin(angulo_) * a2,
      dy: sin(angulo_) * a1 + cos(angulo_) * a2,
      radio: random(30, 60),
      fase: random(0, TWO_PI),
      velocidadPulso: random(0.002, 0.005)
    });
  }

  return { cx: cx_, cy: cy_, particulas: particulas, velocidadDrift: velocidadDrift_, 
  fase: random(0, 1000) };
}

/*buffer aparte para la nebulosa (cúmulos + filamentos), del mismo tamaño que el canvas. La 
nebulosa deriva muy lento (velocidadDrift entre 0.0025 y 0.006 rad/frame). Se dibuja en este buffer 
y se vuelve a calcular de forma intercalada con las estrellas
(ver actualizarBufferNebulosaSiCorresponde); mientras tanto, dibujarFondo() reusa la 
imagen ya calculada con un solo image(), igual que ya se hacía con la viñeta*/
let bufferNebulosa;

function crearBufferNebulosa() 
{
  bufferNebulosa = createGraphics(width, height);
}

/*método: se actualiza en frames múltiplos de 4 (0, 4, 8...) para intercalarse exactamente 
con las estrellas (2, 6, 10...) y nunca coincidir en el mismo frame*/
function actualizarBufferNebulosaSiCorresponde() 
{
  if (frameCount % 4 != 0) 
  {
    return;
  }

  redibujarNebulosa();
}

function redibujarNebulosa() 
{
  bufferNebulosa.clear();

  let contexto = bufferNebulosa.drawingContext;

  //cúmulos, con mezcla aditiva (como una nube tenue vista a ojo desde un telescopio)
  contexto.save();
  contexto.globalCompositeOperation = "lighter";

  for (let n = 0; n < nebulosas.length; n = n + 1) 
  {
    let cumulo = nebulosas[n];
    //deriva lenta y automática de todo el cúmulo, en una trayectoria orgánica (no lineal)
    let derivaX = sin(frameCount * cumulo.velocidadDrift + cumulo.fase) * 70;
    let derivaY = cos(frameCount * cumulo.velocidadDrift * 0.7 + cumulo.fase) * 35;

    for (let i = 0; i < cumulo.particulas.length; i = i + 1) 
    {
      let p = cumulo.particulas[i];
      let pulso = map(sin(frameCount * p.velocidadPulso + p.fase), -1, 1, 0.6, 1.15);
      let x = cumulo.cx + p.dx + derivaX;
      let y = cumulo.cy + p.dy + derivaY;
      let alfa = cumulo.alfaBase * pulso * 8;

      dibujarManchaEnContexto(contexto, x, y, p.radio * pulso, p.colorEstilo, alfa);
    }
  }

  contexto.restore();

  /*vetas de polvo encima de la nebulosa, con mezcla normal (no aditiva) para que resten brillo 
  en vez de sumarlo: es lo que rompe la mancha gris pareja y le da textura más real*/
  contexto.save();
  contexto.fillStyle = "rgb(4, 4, 12)";

  for (let f = 0; f < filamentos.length; f = f + 1) 
  {
    let filamento = filamentos[f];
    let derivaX = sin(frameCount * filamento.velocidadDrift + filamento.fase) * 18;
    let derivaY = cos(frameCount * filamento.velocidadDrift * 0.7 + filamento.fase) * 10;

    for (let i = 0; i < filamento.particulas.length; i = i + 1) 
    {
      let p = filamento.particulas[i];
      let pulso = map(sin(frameCount * p.velocidadPulso + p.fase), -1, 1, 0.7, 1);
      let x = filamento.cx + p.dx + derivaX;
      let y = filamento.cy + p.dy + derivaY;

      let alfaFilamento = 26 * pulso;
      contexto.globalAlpha = alfaFilamento / 255;
      contexto.beginPath();
      contexto.arc(x, y, p.radio * pulso, 0, TWO_PI);
      contexto.fill();
    }
  }

  contexto.globalAlpha = 1;
  contexto.restore();
}

/*aproxima un degradé radial suave dibujando círculos concéntricos con alfa creciente, 
directo sobre el contexto nativo que se le pase (el del buffer de la nebulosa)*/
function dibujarManchaEnContexto(contexto_, x_, y_, radioMax_, colorEstilo_, alfaBase_) 
{
  let capas = 2;
  contexto_.fillStyle = colorEstilo_;

  for (let i = capas; i >= 1; i = i - 1) 
  {
    let radio = radioMax_ * (i / capas);
    let alfa = alfaBase_ * (1 - i / capas + 0.2);

    contexto_.globalAlpha = alfa / 255;
    contexto_.beginPath();
    contexto_.arc(x_, y_, radio, 0, TWO_PI);
    contexto_.fill();
  }
}

//actualiza dinámicamente los filtros de audio y estática según el bloque pisado y el O2/W
function actualizarAudioPorCelda() 
{
  if (!musica || typeof musica.isPlaying !== "function" || !musica.isPlaying()) 
  {
    return;
  }

  // Si no estamos en la pantalla de juego, retornar suavemente a audio limpio
  if (estado != ESTADO_JUEGO || !juego || !juego.astronauta) 
  {
    pesoGris = max(0, pesoGris - 0.05);
    pesoRojo = max(0, pesoRojo - 0.05);
    pesoVerde = min(1, pesoVerde + 0.05);

    if (filtroPasaAltos && filtroPasaBajos) 
    {
      filtroPasaAltos.freq(AUDIO_CONFIG.limpioHp, 0.05);
      filtroPasaBajos.freq(AUDIO_CONFIG.limpioLp, 0.05);
    }
    if (gananciaMusica)
    {
      gananciaMusica.amp(1, 0.05);
    }
    compensacionGrisActual = 1;
    return;
  }

  let dt = constrain(deltaTime / 1000, 0.001, 0.1);
  let tipoActual = juego.astronauta.tipoPisado;

  let targetGris = (tipoActual == TIPO_GRIS_CLARO) ? 1 : 0;
  let targetRojo = (tipoActual == TIPO_ROJO) ? 1 : 0;
  let targetVerde = (tipoActual == TIPO_VERDE) ? 1 : 0;

  // Ataque rápido (~150 ms) y colas de desvanecimiento independientes
  if (targetGris == 1) 
  {
    pesoGris = min(1, pesoGris + dt / AUDIO_CONFIG.tiempoAtaque);
  } 
  else 
  {
    pesoGris = max(0, pesoGris - dt / AUDIO_CONFIG.colaGris);
  }

  if (targetRojo == 1) 
  {
    pesoRojo = min(1, pesoRojo + dt / AUDIO_CONFIG.tiempoAtaque);
  } 
  else 
  {
    pesoRojo = max(0, pesoRojo - dt / AUDIO_CONFIG.colaRojo);
  }

  if (targetVerde == 1) 
  {
    pesoVerde = min(1, pesoVerde + dt / AUDIO_CONFIG.tiempoAtaque);
  } 
  else 
  {
    pesoVerde = max(0, pesoVerde - dt / AUDIO_CONFIG.colaVerde);
  }

  // Continuidad de interferencia en rojo: se mantiene activa mientras dure la cola
  if (pesoRojo > 0.05) 
  {
    interferenciaActiva = true;
  } 
  else if (tipoActual != TIPO_ROJO && interferenciaActiva == true) 
  {
    interferenciaActiva = false;
  }

  // Gradación: intensidad = 1 - (O2W / O2W_MAX), con curva opcional (intensidad^1.5)
  let propO2W = constrain(juego.nivelO2W / O2W_MAX, 0, 1);
  let intensidad = pow(1 - propO2W, AUDIO_CONFIG.exponenteGradacion);

  // Parámetros por celda interpolados con la intensidad
  let grisHpTarget = lerpLog(AUDIO_CONFIG.grisHpSuave, AUDIO_CONFIG.grisHpExtremo, intensidad);
  let grisLpTarget = lerpLog(AUDIO_CONFIG.grisLpSuave, AUDIO_CONFIG.grisLpExtremo, intensidad);

  let rojoLpTarget = lerpLog(AUDIO_CONFIG.rojoLpSuave, AUDIO_CONFIG.rojoLpExtremo, intensidad);
  let rojoEstaticaTarget = lerp(AUDIO_CONFIG.rojoEstaticaSuave, AUDIO_CONFIG.rojoEstaticaExtremo, intensidad);

  // Mezcla de efectos sin pasar por audio limpio en transiciones intermedias
  let sumaEfectos = pesoGris + pesoRojo;
  let pesoLimpio = max(0, 1 - sumaEfectos);

  // Pasaaltos: activo en gris (radio lunar distante), abierto (10 Hz) en limpio y rojo
  let hpFinal = lerpLog(AUDIO_CONFIG.limpioHp, grisHpTarget, pesoGris);

  // Pasabajos: interpolación logarítmica ponderada entre limpio, gris y rojo
  let totalPesosLp = pesoLimpio + pesoGris + pesoRojo;
  let wLimpio = pesoLimpio / totalPesosLp;
  let wGris = pesoGris / totalPesosLp;
  let wRojo = pesoRojo / totalPesosLp;

  let logLpFinal = wLimpio * Math.log(AUDIO_CONFIG.limpioLp) + wGris * Math.log(grisLpTarget) + wRojo * Math.log(rojoLpTarget);
  let lpFinal = Math.exp(logLpFinal);

  // Ruido estático base en rojo
  let ruidoFinal = rojoEstaticaTarget * pesoRojo;

  // Aplicación mediante rampas suaves de p5.sound sin saltos ni clics
  if (filtroPasaAltos && filtroPasaBajos) 
  {
    filtroPasaAltos.freq(hpFinal, 0.05);
    filtroPasaBajos.freq(lpFinal, 0.05);
  }

  if (ruidoInterferencia && pesoRojo > 0.01 && !ruidoActivo) 
  {
    ruidoInterferencia.amp(ruidoFinal, 0.05);
  }

  // El audio en celdas grises compensa la atenuación del filtro pasabanda para sonar al mismo volumen percibido que en celdas verdes y rojas
  let compensacionGris = max(1, AUDIO_CONFIG.compensacionVolumenGris);
  let gananciaObjetivo = lerp(1, compensacionGris, pesoGris);

  if (pesoGris > 0 && nivelMusicaSinFiltro && nivelMusicaFiltrada)
  {
    let nivelSinFiltro = nivelMusicaSinFiltro.getLevel();
    let nivelFiltrado = nivelMusicaFiltrada.getLevel();

    if (nivelSinFiltro > AUDIO_CONFIG.umbralMedicionGris && nivelFiltrado > AUDIO_CONFIG.umbralMedicionGris)
    {
      //la medición ya incluye la intensidad y las rampas del filtro gris; no volver a reducirla por pesoGris
      gananciaObjetivo = max(1, nivelSinFiltro / nivelFiltrado);
    }
    else
    {
      //no subir la ganancia por silencios ni por los cortes originales de interferencia
      gananciaObjetivo = max(gananciaObjetivo, compensacionGrisActual);
    }
  }

  gananciaObjetivo = min(gananciaObjetivo, max(1, AUDIO_CONFIG.topeGananciaGris));
  compensacionGrisActual = gananciaObjetivo;

  if (gananciaMusica)
  {
    gananciaMusica.amp(gananciaObjetivo, 0.05);
  }

  let volumenObjetivo = volumenMusica;

  if (interferenciaActiva == false && musica.isPlaying() == true && abs(musica.getVolume() - volumenObjetivo) > 0.01) 
  {
    musica.amp(volumenObjetivo, 0.1);
  }
}

//comprueba si el efecto visual de fin de partida terminó para mostrar el cuadro con opciones
function efectoFinTerminado() 
{
  if (!juego || juego.resultado == "" || juego.frameDeFin == 0) 
  {
    return false;
  }

  let framesFin = frameCount - juego.frameDeFin;
  let espera = 45;
  if (juego.detalleResultado == "Un meteorito te impactó directamente.") 
  {
    espera = 65;
  } 
  else if (juego.detalleResultado == "La plataforma colapsó.") 
  {
    espera = 65;
  }
  else if (juego.detalleResultado == "Te quedaste sin O2/W.") 
  {
    espera = 75;
  }

  return (framesFin >= espera);
}

//inicia los nodos de síntesis de audio sobre el primer gesto del usuario
function iniciarSintesisAudio() 
{
  if (typeof getAudioContext == "function") 
  {
    let ctx = getAudioContext();
    if (ctx && ctx.state != "running") 
    {
      ctx.resume();
    }
    if (ctx && ctx.state == "running" && sintesisAudioIniciada == false) 
    {
      if (ruidoRespiracion && !ruidoRespiracion.started) 
      {
        try 
        {
          ruidoRespiracion.start();
        } 
        catch(e) {}
      }
      if (oscZumbidoRover && !oscZumbidoRover.started) 
      {
        try 
        {
          oscZumbidoRover.start();
        } 
        catch(e) {}
      }
      if (oscPitidoRover && !oscPitidoRover.started) 
      {
        try 
        {
          oscPitidoRover.start();
        } 
        catch(e) {}
      }
      sintesisAudioIniciada = true;
    }
  }
}

//limpia los temporizadores de síntesis y silencia los generadores
function limpiarSintesisAudio() 
{
  for (let i = 0; i < timeoutsSintesis.length; i = i + 1) 
  {
    clearTimeout(timeoutsSintesis[i]);
  }
  timeoutsSintesis.length = 0;
  pitidoRoverEmitido = false;
  respiracionMuerteEmitida = false;
  tiempoUltimaRespiracion = 0;
  if (ruidoRespiracion) 
  {
    ruidoRespiracion.amp(0, 0.02);
  }
  if (filtroRespiracion) 
  {
    filtroRespiracion.freq(CONFIG_AUDIO_SINTESIS.respiracionFreqFiltro, 0.02);
  }
  if (oscZumbidoRover) 
  {
    oscZumbidoRover.amp(0, 0.02);
  }
  if (oscPitidoRover) 
  {
    oscPitidoRover.amp(0, 0.02);
  }
}

//actualiza dinámicamente los sonidos sintetizados de respiración y zumbido según el O2/W
function actualizarSintesisCritica() 
{
  if (sintesisAudioIniciada == false) 
  {
    iniciarSintesisAudio();
    if (sintesisAudioIniciada == false) 
    {
      return;
    }
  }

  // Fuera de la partida activa, silenciar todo
  if (estado != ESTADO_JUEGO || !juego || !juego.astronauta) 
  {
    if (ruidoRespiracion) 
    {
      ruidoRespiracion.amp(0, 0.05);
    }
    if (oscZumbidoRover) 
    {
      oscZumbidoRover.amp(0, 0.05);
    }
    if (oscPitidoRover) 
    {
      oscPitidoRover.amp(0, 0.05);
    }
    return;
  }

  let nivelO2W = juego.nivelO2W;
  let umbral = CONFIG_AUDIO_SINTESIS.umbralO2WCritico;
  let tipoActual = juego.astronauta.tipoPisado;
  let esRover = (tipoActual == TIPO_ROJO || juego.astronauta.atrapado == true);
  let esAstronauta = (!esRover);
  let tiempoActualSeg = millis() / 1000;

  // 1. ASTRONAUTA EN CELDA GRIS (Respiración con p5.Noise filtrado + p5.Envelope)
  if (esAstronauta == true && tipoActual == TIPO_GRIS_CLARO && nivelO2W < umbral && nivelO2W > 0) 
  {
    let pPerdida = constrain((umbral - nivelO2W) / umbral, 0, 1);
    let intervalo = lerp(CONFIG_AUDIO_SINTESIS.intervaloRespiracionMax, CONFIG_AUDIO_SINTESIS.intervaloRespiracionMin, pPerdida);
    let volPico = lerp(CONFIG_AUDIO_SINTESIS.volumenRespiracionMax, CONFIG_AUDIO_SINTESIS.volumenRespiracionMin, pPerdida);

    let tiempoDesdeUltima = tiempoActualSeg - tiempoUltimaRespiracion;
    if (tiempoDesdeUltima >= duracionCicloRespiracionActual) 
    {
      tiempoUltimaRespiracion = tiempoActualSeg;
      duracionCicloRespiracionActual = intervalo;

      if (filtroRespiracion) 
      {
        filtroRespiracion.freq(CONFIG_AUDIO_SINTESIS.respiracionFreqFiltro);
      }

      // Dispara ciclo de respiración lento perceptible
      if (ruidoRespiracion) 
      {
        ruidoRespiracion.amp(volPico, 0.4);
        let tRespCaida = setTimeout(function() 
        {
          if (ruidoRespiracion && estado == ESTADO_JUEGO) 
          {
            ruidoRespiracion.amp(0, 0.8);
          }
        }, 400);
        timeoutsSintesis.push(tRespCaida);
      }

      if (envRespiracion) 
      {
        envRespiracion.setADSR(0.9, 0.4, 0.25, 1.1);
        envRespiracion.setRange(volPico, 0);
        try 
        {
          envRespiracion.play(ruidoRespiracion);
        } 
        catch(e) {}
      }
    }
  } 
  else if (esAstronauta == true && tipoActual == TIPO_GRIS_CLARO && nivelO2W <= 0) 
  {
    // Al llegar a 0 de O2/W: una última exhalación que se desploma
    if (respiracionMuerteEmitida == false) 
    {
      respiracionMuerteEmitida = true;
      if (ruidoRespiracion && filtroRespiracion) 
      {
        // El corte del pasabanda desciende (~600 Hz a ~150 Hz) a lo largo de la exhalación
        filtroRespiracion.freq(CONFIG_AUDIO_SINTESIS.exhalacionFreqInicio);
        filtroRespiracion.freq(CONFIG_AUDIO_SINTESIS.exhalacionFreqFin, CONFIG_AUDIO_SINTESIS.exhalacionDuracion);

        // Ataque corto hasta el volumen de exhalación (claramente perceptible)
        ruidoRespiracion.amp(CONFIG_AUDIO_SINTESIS.exhalacionVolumen, CONFIG_AUDIO_SINTESIS.exhalacionAtaque);

        // Caída lenta (envolvente que se desploma) hasta volumen 0
        let tCaida = setTimeout(function() 
        {
          if (ruidoRespiracion && estado == ESTADO_JUEGO) 
          {
            ruidoRespiracion.amp(0, CONFIG_AUDIO_SINTESIS.exhalacionRelease);
          }
        }, CONFIG_AUDIO_SINTESIS.exhalacionAtaque * 1000);
        timeoutsSintesis.push(tCaida);

        let tFin = setTimeout(function() 
        {
          if (ruidoRespiracion && estado == ESTADO_JUEGO) 
          {
            ruidoRespiracion.amp(0, 0.05);
          }
        }, CONFIG_AUDIO_SINTESIS.exhalacionDuracion * 1000);
        timeoutsSintesis.push(tFin);

        if (envRespiracion) 
        {
          envRespiracion.setADSR(
            CONFIG_AUDIO_SINTESIS.exhalacionAtaque,
            CONFIG_AUDIO_SINTESIS.exhalacionDecay,
            CONFIG_AUDIO_SINTESIS.exhalacionSustain,
            CONFIG_AUDIO_SINTESIS.exhalacionRelease
          );
          envRespiracion.setRange(CONFIG_AUDIO_SINTESIS.exhalacionVolumen, 0);
          try 
          {
            envRespiracion.play(ruidoRespiracion);
          } 
          catch(e) {}
        }
      }
    }
  }
  else 
  {
    // Si no está en gris, o es rover, o nivel O2W >= umbral: la respiración se detiene
    if (ruidoRespiracion && respiracionMuerteEmitida == false && nivelO2W > 0) 
    {
      ruidoRespiracion.amp(0, 0.05);
    }
  }

  // 2. ROVER EN CELDA ROJA (Zumbido eléctrico sierra ~50-60 Hz)
  if (esRover == true && tipoActual == TIPO_ROJO && nivelO2W < umbral && nivelO2W > 0) 
  {
    let pPerdida = constrain((umbral - nivelO2W) / umbral, 0, 1);
    let freqRover = lerp(CONFIG_AUDIO_SINTESIS.roverZumbidoFreqBase, CONFIG_AUDIO_SINTESIS.roverZumbidoFreqMin, pPerdida);
    let volRover = lerp(CONFIG_AUDIO_SINTESIS.roverZumbidoVolMax, CONFIG_AUDIO_SINTESIS.roverZumbidoVolMin, pPerdida);

    // Micro-fluctuación para simular el fallo eléctrico
    let fluctuacion = 1 + sin(frameCount * 0.4) * 0.15 * pPerdida;
    oscZumbidoRover.freq(freqRover, 0.05);
    oscZumbidoRover.amp(volRover * fluctuacion, 0.05);
  } 
  else 
  {
    if (oscZumbidoRover) 
    {
      oscZumbidoRover.amp(0, 0.05);
    }
  }

  // Al llegar a 0 de O2/W: rover emite pitido breve de comunicación perdida (senoidal ~1200 Hz)
  if (esRover == true && tipoActual == TIPO_ROJO && nivelO2W <= 0) 
  {
    if (pitidoRoverEmitido == false) 
    {
      pitidoRoverEmitido = true;
      if (oscPitidoRover) 
      {
        oscPitidoRover.freq(CONFIG_AUDIO_SINTESIS.roverPitidoFreq);
        oscPitidoRover.amp(CONFIG_AUDIO_SINTESIS.roverPitidoVol, 0.01);
        let tRover = setTimeout(function() 
        {
          if (oscPitidoRover) 
          {
            oscPitidoRover.amp(0, 0.05);
          }
        }, CONFIG_AUDIO_SINTESIS.roverPitidoDuracion * 1000);
        timeoutsSintesis.push(tRover);
      }
    }
  }
}

//Máquina de estados
let estado = ESTADO_MENU;

function draw() 
{
  //guardián: cada 1 segundo verifica que el motor de audio siga activo si la ventana está visible
  if (frameCount % 60 == 0 && document.visibilityState == "visible") 
  {
    if (typeof getAudioContext == "function" && getAudioContext().state != "running") 
    {
      getAudioContext().resume();
    }
  }

  /*teléfono en vertical: el modal HTML cubre la pantalla y la partida no avanza 
  (se corre frameDeInicio para que el cronómetro no gaste tiempo oculto)*/
  if (esTelefonoVertical() == true) 
  {
    if (juego != undefined && estado == ESTADO_JUEGO && juego.resultado == "") 
    {
      juego.frameDeInicio = juego.frameDeInicio + 1;
    }
    return;
  }

  //efecto de interferencia en la música cuando el astronauta está atrapado (rover)
  if (interferenciaActiva == true && musica.isPlaying() == true) 
  {
    /*entrecortado simulando pérdida de señal sin usar pause/play: la señal se alterna entre 
    tramos de duración irregular y el volumen solo cambia al empezar cada tramo (no en cada frame)*/
    if (frameCount - frameUltimoCorteInterferencia >= duracionTramoInterferencia) 
    {
      let sorteo = random(0, 1);

      if (sorteo < 0.35) 
      {
        //corte completo de la señal: la música desaparece y queda solo la estática
        musica.amp(0.0, 0.02);
        volumenEstatica = volumenMusica * 0.25;
        duracionTramoInterferencia = floor(random(6, 20));
      }
      else if (sorteo < 0.7) 
      {
        //señal débil: música muy baja tapada por la estática
        musica.amp(volumenMusica * random(0.15, 0.35), 0.02);
        volumenEstatica = volumenMusica * 0.18;
        duracionTramoInterferencia = floor(random(8, 24));
      }
      else 
      {
        //recuperación parcial: la música vuelve y la estática queda de fondo
        musica.amp(volumenMusica * random(0.6, 0.9), 0.05);
        volumenEstatica = volumenMusica * 0.07;
        duracionTramoInterferencia = floor(random(12, 30));
      }

      ruidoActivo = true;
      frameUltimoCorteInterferencia = frameCount;
    }

    /*estática breve e irregular: ráfagas cortas de intensidad variable separadas por pequeños 
    cortes, el volumen solo cambia al empezar cada ráfaga o corte (no en cada frame)*/
    if (frameCount - frameUltimoCorteEstatica >= duracionCorteEstatica) 
    {
      if (random(0, 1) < 0.4) 
      {
        //pequeño corte: la estática se silencia un instante
        ruidoInterferencia.amp(0, 0.005);
        duracionCorteEstatica = floor(random(1, 4));
      }
      else 
      {
        //ráfaga breve de estática
        ruidoInterferencia.amp(volumenEstatica * random(0.6, 1), 0.005);
        duracionCorteEstatica = floor(random(2, 7));
      }

      frameUltimoCorteEstatica = frameCount;
    }
  }

  //silenciar la estática una sola vez al terminar la interferencia o al apagar la música
  if ((interferenciaActiva == false || musica.isPlaying() == false) && ruidoActivo == true) 
  {
    ruidoInterferencia.amp(0, 0.1);
    ruidoActivo = false;
    duracionTramoInterferencia = 0;
    duracionCorteEstatica = 0;
  }

  //actualización continua de los filtros y efectos acústicos por celda
  actualizarAudioPorCelda();

  //actualización continua de la síntesis de sonidos críticos por bajo O2/W
  actualizarSintesisCritica();

  limpiarPasoPadMovimientoMovil();

  switch(estado) 
  {
    case ESTADO_MENU:
      dibujarFondo();

      push();
      fill(255);
      textFont(fuenteBoton);
      textAlign(CENTER, CENTER);
      textSize(36);
      text("UMBRAL", 640, 187);
      pop();

      /*toggles a los costados del título: música a la izquierda, pantalla completa a la derecha.
      Quedan alineados con el ancho del botón JUGAR (320 de ancho, centrado en 640): el borde 
      izquierdo del de música coincide con el izquierdo de JUGAR (480) y el borde derecho del 
      de pantalla completa coincide con el derecho de JUGAR (800)*/
      dibujarToggle(musica.isPlaying() ? musicaApagarIcono : musicaEncenderIcono, 500, 193, 40);
      dibujarToggle(document.fullscreenElement ? pantallaIncompletaIcono : pantallaCompletaIcono, 
      780, 193, 40);

      dibujarBoton("JUGAR", 640, 258, 320, 48, color(224, 205, 170), color(0));

      dibujarBoton("PUNTAJES", 640, 324, 320, 48);
      dibujarBoton("PERFILES", 640, 390, 320, 48);
      dibujarBoton("INSTRUCCIONES", 640, 456, 320, 48);
      dibujarBoton("CRÉDITOS", 640, 522, 320, 48);
    break;

    case ESTADO_PERFIL:
      dibujarFondo();
    break;

    case ESTADO_INSTRUCCIONES:
      dibujarFondo();
      dibujarBoton("ATRÁS", 640, 617, 320, 48, 0);
      dibujarCuadroInstrucciones();
    break;

    case ESTADO_CREDITOS:
      dibujarFondo();
      dibujarBoton("ATRÁS", 640, 445, 320, 48, 0);

      /*la oración larga se corta a mano en dos líneas y el ancho del cuadro se ajusta a la línea 
      más larga más el margen lateral de dibujarCuadro() (30 a cada lado), equivalente al vertical*/
      let lineasCreditos = ["Autoría: Daniel Toledo", 
      "Este minijuego representa la capacidad tecnológica humana actual", 
      "para explorar el universo, y también sus límites físicos al enfrentarlo."];
      push();
      textFont(fuenteCuadro);
      textSize(18);
      let anchoCreditos = 0;
      for (let i = 0; i < lineasCreditos.length; i = i + 1) 
      {
        anchoCreditos = max(anchoCreditos, textWidth(lineasCreditos[i]));
      }

      dibujarCuadro("", 640, 324, ceil(anchoCreditos) + 60, 146);
      textAlign(CENTER, CENTER);
      fill(255);
      noStroke();
      for (let i = 0; i < lineasCreditos.length; i = i + 1) 
      {
        text(lineasCreditos[i], 640, 290 + i * 34);
      }
      pop();
    break;

    case ESTADO_PUNTAJES:
      dibujarFondo();
      dibujarBoton("ATRÁS", 640, 526, 320, 48, 0);

      //arma el top 3 global únicamente desde umbral_perfiles (un puesto por perfil)
      let top3 = obtenerTop3Puntajes();
      let textoAviso = mostrarAvisoFueraTop3 ? 
      ("Tu mejor puntaje (" + mejorPuntajeDestacado + ") todavía no entra al top 3") : "";
      let textoVacioPuntajes = "Aún no hay puntajes. ¡Jugá una partida!";
      let tamañoIconoPuntajes = 26;
      let lineas1 = [];
      let lineasSub = [];

      for (let i = 0; i < top3.length; i = i + 1) 
      {
        let p = top3[i];
        lineas1.push((i + 1) + ". " + p.nombre + " · " + p.record + " · " + RECOMPENSAS_PUESTO[i] + " ASTRO$");
        let edadCalculada = calcularEdad(p.fechaNacimiento);
        let partesSub = [];
        if (edadCalculada != null) 
        {
          partesSub.push(edadCalculada + " años");
        }
        if (p.recordFecha) 
        {
          partesSub.push(p.recordFecha);
        }
        lineasSub.push(partesSub.join(" · "));
      }

      push();
      textFont(fuenteCuadro);
      textSize(18);
      let anchoContenido = textWidth("MEJORES PUNTAJES");
      if (textoAviso != "") 
      {
        textSize(16);
        anchoContenido = max(anchoContenido, textWidth(textoAviso));
        textSize(18);
      }

      let anchoBloque = 0;
      if (top3.length == 0) 
      {
        anchoBloque = textWidth(textoVacioPuntajes);
        anchoContenido = max(anchoContenido, anchoBloque);
      } 
      else 
      {
        for (let i = 0; i < top3.length; i = i + 1) 
        {
          let anchoFila = textWidth(lineas1[i]) + 8 + tamañoIconoPuntajes;
          let anchoPrefijo = textWidth((i + 1) + ". ");
          textSize(15);
          anchoFila = max(anchoFila, anchoPrefijo + textWidth(lineasSub[i]));
          textSize(18);
          anchoBloque = max(anchoBloque, anchoFila);
        }
        anchoContenido = max(anchoContenido, anchoBloque);
      }
      pop();

      let margenLateralPuntajes = 48;
      let anchoCuadroPuntajes = anchoContenido + margenLateralPuntajes * 2;

      dibujarCuadro("", 640, 310, anchoCuadroPuntajes, 336);

      push();
      textFont(fuenteCuadro);
      textSize(18);
      fill(255);
      noStroke();
      textAlign(CENTER, CENTER);
      text("MEJORES PUNTAJES", 640, 178);

      if (textoAviso != "") 
      {
        textSize(16);
        fill(255, 255, 255, 160);
        text(textoAviso, 640, 212);
      }

      if (top3.length == 0) 
      {
        textSize(18);
        fill(255, 255, 255, 200);
        text(textoVacioPuntajes, 640, 324);
      } 
      else 
      {
        let xInicioFilas = 640 - anchoBloque / 2;
        let yInicioFilas = mostrarAvisoFueraTop3 ? 258 : 238;
        imageMode(CORNER);

        for (let i = 0; i < top3.length; i = i + 1) 
        {
          let p = top3[i];
          let yLinea1 = yInicioFilas + i * 76;
          let yLinea2 = yLinea1 + 25;
          let esDestacado = (p.id == idPerfilDestacadoPuntajes);

          if (esDestacado == true) 
          {
            push();
            rectMode(CENTER);
            fill(224, 205, 170, 34);
            stroke(224, 205, 170, 140);
            strokeWeight(1);
            rect(640, yLinea1 + 12, anchoCuadroPuntajes - 44, 58, 6);
            pop();
          }

          textAlign(LEFT, CENTER);
          textSize(18);
          fill(esDestacado ? color(224, 205, 170) : 255);
          noStroke();
          text(lineas1[i], xInicioFilas, yLinea1);

          let xIcono = xInicioFilas + textWidth(lineas1[i]) + 8;
          image(monedaIcono, xIcono, yLinea1 - tamañoIconoPuntajes / 2, tamañoIconoPuntajes, 
          tamañoIconoPuntajes, MONEDA_RECORTE.x, MONEDA_RECORTE.y, MONEDA_RECORTE.w, MONEDA_RECORTE.h);

          if (lineasSub[i] != "") 
          {
            let prefijo = (i + 1) + ". ";
            let xSub = xInicioFilas + textWidth(prefijo);
            textSize(15);
            fill(255, 255, 255, 155);
            text(lineasSub[i], xSub, yLinea2);
          }
        }
      }
      pop();
    break;

    case ESTADO_JUEGO:
      dibujarFondo();

      //el tiempo mostrado se congela apenas hay resultado (frameDeFin queda fijo)
      let framesTranscurridos;
      if (juego.resultado == "") 
      {
        framesTranscurridos = frameCount - juego.frameDeInicio;
      } 
      else 
      {
        framesTranscurridos = juego.frameDeFin - juego.frameDeInicio;
      }

      let segundosRestantes = 60 - floor(framesTranscurridos / 60);
      if (segundosRestantes < 0) 
      {
        segundosRestantes = 0;
      }

      if (juego.resultado == "") 
      {
        juego.astronauta.actualizar(juego);
        limpiarPasoPadMovimientoMovil();
        juego.actualizarMeteoritos(framesTranscurridos);
        if (esTelefonoHorizontal() == true) 
        {
          actualizarDisparoMovil();
        } 
        else 
        {
          juego.actualizarDisparo();
        }
        juego.satelite.dibujar(framesTranscurridos);
        juego.sonda.dibujar(framesTranscurridos);

        /*las condiciones de derrota van primero: si O2/W o plataforma fallan en el mismo frame 
        en que se acaba el tiempo, cuenta como derrota (hace falta O2/W mayor a cero para ganar)*/
        if (juego.resultado == "" && juego.nivelO2W <= 0) 
        {
          juego.resultado = "DERROTA";
          juego.detalleResultado = "Te quedaste sin O2/W.";
          juego.frameDeFin = frameCount;
          interferenciaActiva = false;
        }
        else if (juego.resultado == "" && juego.cantidadBloqueadas >= juego.totalCeldasActivas * juego.porcentajeColapso) 
        {
          juego.resultado = "DERROTA";
          juego.detalleResultado = "La plataforma colapsó.";
          juego.frameDeFin = frameCount;
          interferenciaActiva = false;
        }
        else if (juego.resultado == "" && segundosRestantes <= 0) 
        {
          juego.resultado = "VICTORIA";
          juego.frameDeFin = frameCount;
          interferenciaActiva = false;
        }

        //recién se fijó el resultado en este mismo frame: se calculan los datos finales una única vez
        if (juego.resultado != "") 
        {
          let segundosSobrevividos = floor(framesTranscurridos / 60);
          if (segundosSobrevividos > 60) 
          {
            segundosSobrevividos = 60;
          }

          let porcentajeIntactaFinal = 100 - floor((juego.cantidadBloqueadas / 
          juego.totalCeldasActivas) * 100);

          juego.segundosFinales = segundosSobrevividos;
          juego.porcentajeIntactaFinal = porcentajeIntactaFinal;
          if (juego.resultado == "VICTORIA") 
          {
            juego.puntajeFinal = round((juego.nivelO2W + porcentajeIntactaFinal + juego.cantidadDesviados) / 3);
          } 
          else 
          {
            juego.puntajeFinal = 0;
          }
          juego.perfilConfirmado = false;
          juego.modalFinAbierto = false;
        }
      }

      //[CUBO] Durante la vibración de impacto o colapso se dibuja dinámicamente; luego se usa la capa pre-renderizada
      if (frameCount - juego.frameVibra < 6 || (juego.resultado == "DERROTA" && juego.detalleResultado == "La plataforma colapsó.")) 
      {
        juego.dibujarPlataforma();
      } 
      else if (bufferPlataforma) 
      {
        image(bufferPlataforma, 0, 0);
      } 
      else 
      {
        juego.dibujarPlataforma();
      }
      juego.astronauta.dibujar();
      juego.dibujarMeteoritos();


      /*HUD: tiempo como cronómetro, O2/W como batería (verde = vida, rojo = daño) e integridad 
      de la plataforma como círculo (gris claro = celdas intactas, gris oscuro = bloqueadas)*/
      push();

      //tiempo restante en formato M:SS
      let segundosSoloRestantes = segundosRestantes % 60;
      let textoSegundos = segundosSoloRestantes < 10 ? "0" + segundosSoloRestantes : "" + 
      segundosSoloRestantes;
      let textoTiempo = floor(segundosRestantes / 60) + ":" + textoSegundos;

      noStroke();
      fill(255);
      textFont(fuenteCuadro);
      textAlign(RIGHT, TOP);
      textSize(24);
      text(textoTiempo, 1225, 50);

      /*batería de O2/W: fondo rojo (daño) con relleno verde proporcional a lo que queda. bateriaX 
      centrada con el círculo de plataforma (circuloX) y bateriaY afinada para quedar equidistante 
      entre el cronómetro (arriba) y el círculo de plataforma (abajo)*/
      let bateriaX = 1165;
      let bateriaY = 92;
      let bateriaAncho = 72;
      let bateriaAlto = 24;
      let fraccionO2W = juego.nivelO2W / 90;
      if (fraccionO2W < 0) 
      {
        fraccionO2W = 0;
      }

      noStroke();
      fill(200, 40, 40);
      rect(bateriaX, bateriaY, bateriaAncho, bateriaAlto);
      //el verde se ancla a la derecha, así el rojo crece de izquierda a derecha
      fill(60, 200, 90);
      rect(bateriaX + bateriaAncho * (1 - fraccionO2W), bateriaY, bateriaAncho * fraccionO2W, bateriaAlto);
      noFill();
      stroke(255);
      strokeWeight(2);
      rect(bateriaX, bateriaY, bateriaAncho, bateriaAlto, 4);
      noStroke();
      fill(255);
      rect(bateriaX + bateriaAncho, bateriaY + bateriaAlto / 2 - 5, 5, 10);

      //círculo de integridad de la plataforma: gris oscuro de fondo, gris claro por lo intacto
      let circuloX = 1201;
      let circuloY = 158;
      let circuloRadio = 22;
      let fraccionIntacta = 1 - (juego.cantidadBloqueadas / juego.totalCeldasActivas);
      if (fraccionIntacta < 0) 
      {
        fraccionIntacta = 0;
      }

      noStroke();
      fill(70);
      ellipse(circuloX, circuloY, circuloRadio * 2, circuloRadio * 2);
      fill(210);
      if (fraccionIntacta > 0) 
      {
        //el gris claro termina siempre arriba, así el gris oscuro crece desde arriba en sentido horario
        arc(circuloX, circuloY, circuloRadio * 2, circuloRadio * 2, -HALF_PI + 
        (1 - fraccionIntacta) * TWO_PI, -HALF_PI + TWO_PI, PIE);
      }

      pop();

      //efecto visual del disparo
      if (frameCount - frameDisparo < 8) 
      {
        push();
        noFill();
        stroke(255, 120, 60, map(frameCount - frameDisparo, 0, 8, 255, 0));
        strokeWeight(2);
        circle(disparoX, disparoY, (frameCount - frameDisparo) * 6);
        pop();
      }

      //modal de perfil al finalizar y luego cuadro con frase y opciones (después de los efectos)
      if (juego.resultado != "" && efectoFinTerminado() == true) 
      {
        if (juego.perfilConfirmado == false) 
        {
          if (juego.modalFinAbierto == false) 
          {
            abrirModalFinPartida();
          }
        }
        else 
        {
          let segundosJugados = floor(framesTranscurridos / 60);
          if (segundosJugados > 60) 
          {
            segundosJugados = 60;
          }

          let lineaSobreviviste = "Sobreviviste " + segundosJugados + " segundos.";
          let textoResultado;

          //sin "VICTORIA"/"DERROTA": la cita y su autora van debajo de la frase que corresponde
          if (juego.resultado == "VICTORIA") 
          {
            textoResultado = lineaSobreviviste + 
            "\n\"El cuerpo humano está hecho para la Tierra.\"" + 
            "\nNoel de Castro · Ingeniera biomédica";
          } 
          else if (juego.detalleResultado == "Te quedaste sin O2/W.") 
          {
            textoResultado = juego.detalleResultado + 
            "\n\"En el espacio los recursos son limitados.\"" + 
            "\nMaría Fernanda Mora · Química analítica" + 
            "\n" + lineaSobreviviste;
          } 
          else 
          {
            textoResultado = juego.detalleResultado + 
            "\n\"El peso es todo en el espacio.\"" + 
            "\nClara O'Farrell · Ingeniera mecánica y aeroespacial" + 
            "\n" + lineaSobreviviste;
          }

          //si ganó y entró al top 3, se suma la recompensa en ASTRO$ según el puesto
          let lineaRecompensa = "";
          if (juego.resultado == "VICTORIA" && juego.puestoObtenido != -1) 
          {
            lineaRecompensa = "Puesto " + (juego.puestoObtenido + 1) + ": ganaste " + 
            RECOMPENSAS_PUESTO[juego.puestoObtenido] + " ASTRO$";
            textoResultado = textoResultado + "\n" + lineaRecompensa;
          }

          /*máximo 4 líneas (igual que antes con la recompensa), así el alto y los márgenes 
          verticales no cambian; se ensancha para que la línea de la autora no se corte*/
          dibujarCuadro(textoResultado, 640, 327, 640, 230);

          if (lineaRecompensa != "") 
          {
            dibujarMoneda(lineaRecompensa, 640, 327 + 51);
          }
          dibujarBoton("JUGAR DE NUEVO", 640, 469, 320, 48, 0);
          dibujarBoton("INICIO", 640, 535, 320, 48, 0);
        }
      }
    break;
  }

  if (hayModalAbierto() == false) 
  {
    dibujaPuntero();
  }
  limpiarPasoPadMovimientoMovil();
}

//se llama una única vez por click (sirve para los botones del menú)
function mousePressed(evento_)
{
  if (esTelefono() == true && evento_ != undefined &&
  (evento_.pointerId == undefined || lienzo == undefined || evento_.target != lienzo.elt))
  {
    return;
  }
  if (typeof getAudioContext == "function" && getAudioContext().state != "running") 
  {
    getAudioContext().resume();
  }
  iniciarSintesisAudio();

  if (hayModalAbierto() == true || frameCount - frameCierreModal < 6) 
  {
    return;
  }

  //Móvil: zona de detección más amplia alrededor de los toggles (el dibujo sigue en 40)
  let zonaToggle = esTelefono() ? 72 : 40;

  switch(estado) 
  {
    case ESTADO_MENU:
      if(mouseOverRect(500, 193, zonaToggle, zonaToggle))
      {
        haptic("ui");
        /*se reanuda el AudioContext y se arranca/pausa la música en el mismo paso síncrono del 
        click: si loop() se llama recién adentro del .then() de userStartAudio(), ese llamado 
        queda afuera del gesto original y en algunos navegadores el sonido no arranca hasta 
        recargar la página*/
        if (getAudioContext().state != "running") 
        {
          getAudioContext().resume();
        }

        if (musica.isPlaying())
        {
          musica.pause();
        }
        else
        {
          musica.setLoop(true);
          musica.loop();
          //asegurar volumen normal al reanudar
          musica.amp(volumenMusica, 0.1);
        }
      }

      if(mouseOverRect(780, 193, zonaToggle, zonaToggle))
      {
        haptic("ui");
        alternarPantallaCompleta();
      }

      if(mouseOverRect(640, 258, 320, 48))
      {
        haptic("ui");
        //frameCount para la partida arranca acá, no antes
        juego.frameDeInicio = frameCount;
        juego.reiniciar();
        estado = ESTADO_JUEGO;
      }

      if(mouseOverRect(640, 324, 320, 48))
      {
        haptic("ui");
        idPerfilDestacadoPuntajes = "";
        mostrarAvisoFueraTop3 = false;
        estado = ESTADO_PUNTAJES;
      }
      if(mouseOverRect(640, 390, 320, 48))
      {
        haptic("ui");
        estado = ESTADO_PERFIL;
        abrirPantallaPerfil();
      }
      chequearClick(640, 456, 320, 48, ESTADO_INSTRUCCIONES);
      chequearClick(640, 522, 320, 48, ESTADO_CREDITOS);
    break;

    case ESTADO_INSTRUCCIONES:
      chequearClick(640, 617, 320, 48, ESTADO_MENU);
      if (esTelefono() == true && typeof navigator.vibrate == "function" && mouseOverRect(vibracionBotonX, vibracionBotonY, 44, 44))
      {
        vibracionActiva = !vibracionActiva;
        guardarPreferenciaVibracion();
        haptic("ui");
      }
    break;

    case ESTADO_CREDITOS:
      chequearClick(640, 445, 320, 48, ESTADO_MENU);
    break;

    case ESTADO_PUNTAJES:
      if(mouseOverRect(640, 526, 320, 48)) 
      {
        haptic("ui");
        idPerfilDestacadoPuntajes = "";
        mostrarAvisoFueraTop3 = false;
        estado = ESTADO_MENU;
      }
    break;

    case ESTADO_JUEGO:
      if (juego.resultado != "" && efectoFinTerminado() == true && juego.perfilConfirmado == true) 
      {
        if(mouseOverRect(640, 469, 320, 48))
        {
          haptic("ui");
          //mismo reinicio que el botón JUGAR del menú
          juego.frameDeInicio = frameCount;
          juego.reiniciar();
          estado = ESTADO_JUEGO;
        }
        if(mouseOverRect(640, 535, 320, 48))
        {
          haptic("ui");
          limpiarEstadoFinPartida();
          cerrarModales();
          estado = ESTADO_MENU;
        }
      }
    break;
  }
}

/*Móvil: toma las coordenadas del toque sobre el canvas escalado. Los botones HTML
conservan su click y no activan los botones dibujados dentro del juego.*/
function touchStarted(evento_)
{
  if (typeof getAudioContext == "function" && getAudioContext().state != "running") 
  {
    getAudioContext().resume();
  }
  iniciarSintesisAudio();

  if (esTelefono() == false || lienzo == undefined || evento_ == undefined ||
  evento_.target != lienzo.elt)
  {
    return true;
  }
  return false;
}

//[CUBO] Regenera la capa cacheada si cambia el tamaño de la ventana
function windowResized() 
{
  if (typeof generarPlataformaCubo === "function") 
  {
    generarPlataformaCubo();
  }
  aplicarPixelDensityMovil();
  actualizarOrientacionMovil();
}

//Programación Orientada a Objetos con Inteligencia Artificial

//Clases

class Juego 
{
  constructor() 
  {
    //propiedades de la plataforma
    this.tamañoBloque = 45;
    this.cantidadColumnas = 26;
    //[CUBO] 6 filas para no superar la mitad de la pantalla (y <= 360)
    this.cantidadFilasPlataforma = 6;
    this.cantidadActivaInicial = 26;
    this.decrementoPorFila = 2;
    this.centroXPlataforma = 640;
    this.centroYPlataforma = 720;
    this.filas = [];
    this.generarFilas();

    /*vibración localizada: celda (fila y columna) del último impacto y frame en que ocurrió, 
    para sacudir solo esa celda y al personaje si está cerca durante unos pocos frames*/
    this.filaVibra = 0;
    this.columnaVibra = 0;
    this.frameVibra = -100;

    /*arrays reutilizables para obtenerCeldaActivaAlAzar() y obtenerCeldaGrisClaroAlAzar(): 
    se vacían con .length = 0 y se llenan de nuevo sobre el mismo array. Se usan pares 
    distintos para cada método porque obtenerCeldaGrisClaroAlAzar() puede llamarse en medio 
    de un uso de obtenerCeldaActivaAlAzar() (agotarVerde) y no deben pisarse entre sí*/
    this._cacheFilasActivas = [];
    this._cacheColumnasActivas = [];
    this._cacheFilasGrisClaro = [];
    this._cacheColumnasGrisClaro = [];

    //frame en el que arranca la partida (se actualiza al presionar JUGAR)
    this.frameDeInicio = 0;
    //frame en el que termina la partida (se fija una única vez al haber resultado)
    this.frameDeFin = 0;

    //nivel de O2/W, por posición del astronauta (no por tiempo puro)
    this.nivelO2W = 90;
    this.cantidadDescuentoNivelGris = 3;
    this.cantidadDescuentoNivelRojo = 9;
    //cuánto tiempo queda atrapado el Rover en un bloque rojo antes de liberarse solo
    this.duracionAtrapadoFrames = 360;

    /*un bloque verde (Tierra) no estabiliza para siempre: si el usuario permanece quieto 
    demasiado tiempo, se agota y pasa a gris claro (Luna), como cualquier otro. Así no 
    alcanza con plantarse en un solo bloque verde*/
    this.duracionVerdeFrames = 240;

    //resultado de la partida ("" mientras se juega, "VICTORIA" o "DERROTA" al terminar)
    this.resultado = "";
    this.detalleResultado = "";

    //puesto obtenido en la tabla al ganar (0, 1 o 2), -1 si no entró al top 3
    this.puestoObtenido = -1;
    //datos calculados al terminar la partida y confirmación del perfil
    this.segundosFinales = 0;
    this.porcentajeIntactaFinal = 100;
    this.puntajeFinal = 0;
    this.perfilConfirmado = false;
    this.modalFinAbierto = false;

    /*integridad de la plataforma: si se bloquea demasiado (no solo la celda propia), se 
    pierde la partida aunque el O2/W esté bien. Así no alcanza con defender un solo bloque*/
    this.totalCeldasActivas = this.contarCeldasActivas();
    this.cantidadBloqueadas = 0;
    this.porcentajeColapso = 0.3;

    /*meteoritos: pool fijo de objetos reciclados (ver generarPoolMeteoritos), en vez de crear 
    uno nuevo por cada aparición. Evita el picoteo de rendimiento por recolección de basura 
    cuando se crean/descartan muchos objetos seguidos*/
    this.generarPoolMeteoritos();
    //el ritmo de aparición arranca más tranquilo y se acelera hacia el final de la partida
    this.intervaloMeteoritoInicial = 46;
    this.intervaloMeteoritoFinal = 24;
    this.frameUltimoMeteorito = 0;

    /*disparo contra meteoritos (click izquierdo sostenido, con enfriamiento entre disparo y 
    disparo)*/
    this.proximoFrameDisparo = 0;
    this.cooldownDisparo = 15;
    this.radioDisparo = 26;
    //cuántos meteoritos desvió el jugador de un disparo en esta partida
    this.cantidadDesviados = 0;

    //astronauta: se mueve por filas y columnas, cambia a Rover si queda atrapado en rojo
    this.astronauta = new Astronauta(floor(this.cantidadColumnas / 2), this);

    //extras: solo ambientación de fondo, no interactúan con la partida
    this.satelite = new Satelite();
    this.sonda = new Sonda();
  }

  //método: genera (o regenera) el array 2D de la plataforma, fila por fila
  generarFilas() 
  {
    this.filas = [];

    for (let i = 1; i <= this.cantidadFilasPlataforma; i = i + 1) 
    {
      let cantidadActivaEnEstaFila = this.cantidadActivaInicial - (i - 1) * this.decrementoPorFila;

      if (cantidadActivaEnEstaFila < 1) 
      {
        cantidadActivaEnEstaFila = 1;
      }

      this.filas.push(new Fila(i, cantidadActivaEnEstaFila, this.cantidadColumnas, this.tamañoBloque, 
      this.centroXPlataforma, this.centroYPlataforma));
    }

    this.garantizarVerde();

    //[CUBO] Actualiza la plataforma de cubos si se regeneran las filas
    if (typeof generarPlataformaCubo === "function") 
    {
      generarPlataformaCubo();
    }
  }

  //método: si ningún bloque salió verde al azar, fuerza uno para que siempre haya al menos uno
  garantizarVerde() 
  {
    let hayVerde = false;

    for (let i = 0; i < this.filas.length; i = i + 1) 
    {
      for (let j = 0; j < this.cantidadColumnas; j = j + 1) 
      {
        if (this.filas[i].bloques[j] == TIPO_VERDE) 
        {
          hayVerde = true;
        }
      }
    }

    if (hayVerde == false) 
    {
      let filaElegida = floor(random(this.filas.length));
      let columnaElegida = floor(random(this.cantidadColumnas));

      if (this.filas[filaElegida].bloques[columnaElegida] != TIPO_VACIO) 
      {
        this.filas[filaElegida].bloques[columnaElegida] = TIPO_VERDE;
      }
    }
  }

  //método: reinicia el estado de una partida nueva (sin recrear todo el objeto Juego)
  reiniciar() 
  {
    if (typeof getAudioContext == "function" && getAudioContext().state != "running") 
    {
      getAudioContext().resume();
    }

    frameUltimoSonidoMeteorito = -10;
    interferenciaActiva = false;
    frameUltimoCorteInterferencia = 0;
    volumenMusica = 0.22;

    if (musica.isPlaying() == true) 
    {
      musica.amp(volumenMusica, 0.1);
    }

    pesoGris = 0;
    pesoRojo = 0;
    pesoVerde = 1;
    compensacionGrisActual = 1;
    if (gananciaMusica)
    {
      gananciaMusica.amp(1, 0.05);
    }
    if (filtroPasaAltos && filtroPasaBajos) 
    {
      filtroPasaAltos.freq(AUDIO_CONFIG.limpioHp, 0.05);
      filtroPasaBajos.freq(AUDIO_CONFIG.limpioLp, 0.05);
    }
    if (ruidoInterferencia) 
    {
      ruidoInterferencia.amp(0, 0.05);
    }
    limpiarSintesisAudio();

    this.generarFilas();
    this.nivelO2W = 90;
    this.resultado = "";
    this.detalleResultado = "";
    this.puestoObtenido = -1;
    this.segundosFinales = 0;
    this.porcentajeIntactaFinal = 100;
    this.puntajeFinal = 0;
    this.perfilConfirmado = false;
    this.modalFinAbierto = false;
    this.frameDeFin = 0;
    cerrarModales();
    this.totalCeldasActivas = this.contarCeldasActivas();
    this.cantidadBloqueadas = 0;
    this.generarPoolMeteoritos();
    this.frameUltimoMeteorito = 0;
    this.proximoFrameDisparo = 0;
    this.cantidadDesviados = 0;
    this.astronauta = new Astronauta(floor(this.cantidadColumnas / 2), this);

    //[CUBO] Sincroniza la plataforma de cubos con la nueva partida
    if (typeof generarPlataformaCubo === "function") 
    {
      generarPlataformaCubo();
    }
  }

  //[CUBO] Devuelve la coordenada Y de la superficie (tapa superior) de una fila
  obtenerYFila(fila_) 
  {
    let W = this.tamañoBloque;
    let altoTapa = round(W * CONFIG_CUBO.altoTapa);
    let paso = W + altoTapa;
    return this.centroYPlataforma - (fila_ - 1) * paso - W;
  }

  /*método: crea de una vez un lote fijo de meteoritos "apagados" (activo: false), muy por 
  encima del pico real de meteoritos simultáneos (~8-10), para tener margen de sobra. Se 
  reutilizan durante toda la partida en vez de crear/descartar objetos nuevos todo el tiempo*/
  generarPoolMeteoritos() 
  {
    this.meteoritos = [];

    for (let i = 0; i < 45; i = i + 1) 
    {
      this.meteoritos.push(new Meteorito());
    }
  }

  /*[CUBO] Dibuja todas las filas de la plataforma con cubos pseudo-3D,
  recorriendo de la más lejana (arriba) a la más cercana (abajo) para oclusión correcta*/
  dibujarPlataforma() 
  {
    for (let i = this.filas.length - 1; i >= 0; i = i - 1) 
    {
      this.filas[i].dibujar();
    }
  }

  //método: devuelve el número de fila (superficie) más alto activo para una columna dada
  obtenerFilaSuperficie(columna_) 
  {
    for (let i = this.filas.length - 1; i >= 0; i = i - 1) 
    {
      if (this.filas[i].bloques[columna_] != TIPO_VACIO) 
      {
        return this.filas[i].numeroDeFila;
      }
    }

    return 0;
  }

  /*método: devuelve el tipo de bloque de una celda puntual (fila y columna exactas), 
  para el movimiento vertical*/
  obtenerTipoDeCelda(fila_, columna_) 
  {
    if (fila_ < 1 || fila_ > this.filas.length) 
    {
      return TIPO_VACIO;
    }

    return this.filas[fila_ - 1].bloques[columna_];
  }

  //método: devuelve la columna donde empieza el rango activo de una fila puntual
  obtenerColumnaInicioFila(fila_) 
  {
    return this.filas[fila_ - 1].columnaInicio;
  }

  //método: devuelve la columna donde termina (exclusivo) el rango activo de una fila puntual
  obtenerColumnaFinFila(fila_) 
  {
    return this.filas[fila_ - 1].columnaFin;
  }

  /*método: para el toroide horizontal. Busca, desde un extremo de la fila hacia el otro,
  la primera columna activa que NO esté bloqueada. Así, si el extremo exacto quedó
  bloqueado por un meteorito, el toroide sigue funcionando con la celda libre más cercana
  a ese extremo (en vez de romperse para siempre). Devuelve -1 si toda la fila está bloqueada*/
  buscarColumnaLibreDesdeExtremo(fila_, columnaInicio_, columnaFin_, desdeLaDerecha_) 
  {
    if (desdeLaDerecha_ == true) 
    {
      for (let columna = columnaFin_ - 1; columna >= columnaInicio_; columna = columna - 1) 
      {
        if (this.obtenerTipoDeCelda(fila_, columna) != TIPO_GRIS_OSCURO) 
        {
          return columna;
        }
      }
    } 
    else 
    {
      for (let columna = columnaInicio_; columna < columnaFin_; columna = columna + 1) 
      {
        if (this.obtenerTipoDeCelda(fila_, columna) != TIPO_GRIS_OSCURO) 
        {
          return columna;
        }
      }
    }

    return -1;
  }

  /*método: para el toroide vertical. Misma idea que buscarColumnaLibreDesdeExtremo, pero
  recorriendo las filas de una columna puntual. Devuelve -1 si toda la columna está bloqueada*/
  buscarFilaLibreDesdeExtremo(columna_, filaTecho_, desdeArriba_) 
  {
    if (desdeArriba_ == true) 
    {
      for (let fila = filaTecho_; fila >= 1; fila = fila - 1) 
      {
        if (this.obtenerTipoDeCelda(fila, columna_) != TIPO_GRIS_OSCURO) 
        {
          return fila;
        }
      }
    } 
    else 
    {
      for (let fila = 1; fila <= filaTecho_; fila = fila + 1) 
      {
        if (this.obtenerTipoDeCelda(fila, columna_) != TIPO_GRIS_OSCURO) 
        {
          return fila;
        }
      }
    }

    return -1;
  }

  /*método: junta todas las celdas activas (no vacías) de toda la plataforma y elige una al 
  azar, para que el meteorito pueda caer en cualquier bloque (no solo en la superficie).
  se usan dos arrays paralelos (fila y columna) en vez de un array de objetos, y se
  devuelve un array de 2 elementos: [fila, columna]*/
  obtenerCeldaActivaAlAzar() 
  {
    let filasActivas = this._cacheFilasActivas;
    let columnasActivas = this._cacheColumnasActivas;
    filasActivas.length = 0;
    columnasActivas.length = 0;

    for (let i = 0; i < this.filas.length; i = i + 1) 
    {
      for (let columna = 0; columna < this.cantidadColumnas; columna = columna + 1) 
      {
        if (this.filas[i].bloques[columna] != TIPO_VACIO) 
        {
          filasActivas.push(this.filas[i].numeroDeFila);
          columnasActivas.push(columna);
        }
      }
    }

    let indiceElegido = floor(random(filasActivas.length));

    return [filasActivas[indiceElegido], columnasActivas[indiceElegido]];
  }

  /*método: marca como bloqueado un bloque puntual (fila y columna), tras el impacto de un 
  meteorito*/
  marcarBloqueado(fila_, columna_) 
  {
    //sólo suma al contador de colapso la primera vez que ESE bloque se bloquea
    if (this.filas[fila_ - 1].bloques[columna_] != TIPO_GRIS_OSCURO) 
    {
      this.cantidadBloqueadas = this.cantidadBloqueadas + 1;
    }

    this.filas[fila_ - 1].bloques[columna_] = TIPO_GRIS_OSCURO;

    this.filaVibra = fila_;
    this.columnaVibra = columna_;
    this.frameVibra = frameCount;

    // [CUBO] Actualiza la plataforma al bloquearse una celda
    if (typeof generarPlataformaCubo === "function") 
    {
      generarPlataformaCubo();
    }
  }

  /*método: agota un bloque verde puntual (pasa a gris claro, como la Luna) y lo reubica en 
  otro gris claro al azar*/
  agotarVerde(fila_, columna_) 
  {
    this.filas[fila_ - 1].bloques[columna_] = TIPO_GRIS_CLARO;

    let celdaNueva = this.obtenerCeldaGrisClaroAlAzar(fila_, columna_);

    if (celdaNueva[0] != -1) 
    {
      this.filas[celdaNueva[0] - 1].bloques[celdaNueva[1]] = TIPO_VERDE;
    }

    // [CUBO] Actualiza la plataforma al reubicarse el bloque verde
    if (typeof generarPlataformaCubo === "function") 
    {
      generarPlataformaCubo();
    }
  }

  /*método: elige al azar una celda de tipo gris claro entre toda la plataforma (para 
  reubicar un verde agotado), excluyendo la celda que se acaba de agotar. Devuelve 
  [-1, -1] si no queda ninguna disponible*/
  obtenerCeldaGrisClaroAlAzar(filaExcluida_, columnaExcluida_) 
  {
    let filasCandidatas = this._cacheFilasGrisClaro;
    let columnasCandidatas = this._cacheColumnasGrisClaro;
    filasCandidatas.length = 0;
    columnasCandidatas.length = 0;

    for (let i = 0; i < this.filas.length; i = i + 1) 
    {
      for (let columna = 0; columna < this.cantidadColumnas; columna = columna + 1) 
      {
        let esLaMismaCelda = (this.filas[i].numeroDeFila == filaExcluida_ && 
        columna == columnaExcluida_);

        if (this.filas[i].bloques[columna] == TIPO_GRIS_CLARO && esLaMismaCelda == false) 
        {
          filasCandidatas.push(this.filas[i].numeroDeFila);
          columnasCandidatas.push(columna);
        }
      }
    }

    if (filasCandidatas.length == 0) 
    {
      return [-1, -1];
    }

    let indiceElegido = floor(random(filasCandidatas.length));

    return [filasCandidatas[indiceElegido], columnasCandidatas[indiceElegido]];
  }

  /*método: cuenta cuantas celdas activas (no vacías) tiene toda la plataforma, para el 
  porcentaje de colapso*/
  contarCeldasActivas() 
  {
    let total = 0;

    for (let i = 0; i < this.filas.length; i = i + 1) 
    {
      for (let columna = 0; columna < this.cantidadColumnas; columna = columna + 1) 
      {
        if (this.filas[i].bloques[columna] != TIPO_VACIO) 
        {
          total = total + 1;
        }
      }
    }

    return total;
  }

  /*método: genera meteoritos nuevos y actualiza los existentes. El intervalo entre 
  apariciones se interpola desde intervaloMeteoritoInicial hasta intervaloMeteoritoFinal 
  a lo largo de los 60 segundos, así la partida se pone más difícil hacia el final*/
  actualizarMeteoritos(framesTranscurridos_) 
  {
    let progresoPartida = constrain(framesTranscurridos_ / (60 * 60), 0, 1);
    let intervaloActual = lerp(this.intervaloMeteoritoInicial, this.intervaloMeteoritoFinal, 
    progresoPartida);

    if (framesTranscurridos_ - this.frameUltimoMeteorito >= intervaloActual) 
    {
      let meteoritoReciclado = this.buscarMeteoritoLibre();

      if (meteoritoReciclado != null) 
      {
        meteoritoReciclado.generar(this);
      }

      this.frameUltimoMeteorito = framesTranscurridos_;
    }

    for (let i = 0; i < this.meteoritos.length; i = i + 1) 
    {
      this.meteoritos[i].actualizar(this);
    }
  }

  /*método: busca en el pool un meteorito que no esté activo ni explotando (disponible para 
  reciclar). Si el pool estuviera lleno de meteoritos ocupados, devuelve null y esa aparición 
  puntual se salta (con 45 de margen sobre un pico real de ~8-10, no debería pasar nunca)*/
  buscarMeteoritoLibre() 
  {
    for (let i = 0; i < this.meteoritos.length; i = i + 1) 
    {
      if (this.meteoritos[i].activo == false && this.meteoritos[i].explotando == false) 
      {
        return this.meteoritos[i];
      }
    }

    return null;
  }

  /*método: dibuja todos los meteoritos (activos o en animación de explosión). Los que están 
  apagados y sin explotar se quedan en el array sin hacer nada, esperando ser reciclados por 
  buscarMeteoritoLibre() — ya no se podan ni se vuelven a crear*/
  dibujarMeteoritos() 
  {
    for (let i = 0; i < this.meteoritos.length; i = i + 1) 
    {
      this.meteoritos[i].dibujar();
    }
  }

  //método: mientras se mantenga presionado el click izquierdo, dispara contra el meteorito en ráfaga
  actualizarDisparo() 
  {
    if (mouseIsPressed == false) 
    {
      return;
    }

    if (frameCount < this.proximoFrameDisparo) 
    {
      return;
    }

    for (let i = 0; i < this.meteoritos.length; i = i + 1) 
    {
      let m = this.meteoritos[i];

      if (m.activo == true && m.desviado == false && dist(m.x, m.y, miraX, miraY) < this.radioDisparo) 
      {
        m.interceptar();
        this.cantidadDesviados = this.cantidadDesviados + 1;
        disparoX = m.x;
        disparoY = m.y;
        frameDisparo = frameCount;
        this.proximoFrameDisparo = frameCount + this.cooldownDisparo;
        break;
      }
    }
  }
}

class Fila 
{
  constructor(numeroDeFila_, cantidadActiva_, cantidadColumnas_, tamañoBloque_, centroX_, centroY_) 
  {
    //propiedades
    this.numeroDeFila = numeroDeFila_;
    this.cantidadActiva = cantidadActiva_;
    this.cantidadColumnas = cantidadColumnas_;
    this.tamañoBloque = tamañoBloque_;
    this.centroX = centroX_;
    this.centroY = centroY_;
    this.bloques = [];

    /*bucle de construcción: recorre las columnas y arma esta fila, con tipo aleatorio en 
    cada fila activa se guardan columnaInicio/columnaFin como propiedades: son el rango activo 
    real de ESTA fila, usado después para el toroide horizontal (cada fila de la pirámide 
    tiene su propio ancho)*/
    this.columnaInicio = floor((this.cantidadColumnas - this.cantidadActiva) / 2);
    this.columnaFin = this.columnaInicio + this.cantidadActiva;

    for (let columna = 0; columna < this.cantidadColumnas; columna = columna + 1) 
    {
      if (columna >= this.columnaInicio && columna < this.columnaFin) 
      {
        this.bloques[columna] = this.tipoAleatorio();
      } 
      else 
      {
        this.bloques[columna] = TIPO_VACIO;
      }
    }
  }

  //método: sortea el tipo de un bloque activo (gris claro, rojo o verde)
  tipoAleatorio() 
  {
    let numeroAleatorio = random();

    if (numeroAleatorio < 0.7) 
    {
      return TIPO_GRIS_CLARO;
    } 
    else if (numeroAleatorio < 0.9) 
    {
      return TIPO_ROJO;
    } 
    else 
    {
      return TIPO_VERDE;
    }
  }

  //[CUBO] Dibuja esta fila como cubos sólidos pseudo-3D
  dibujar() 
  {
    let W = this.tamañoBloque;
    let altoTapa = round(W * CONFIG_CUBO.altoTapa);
    let paso = W + altoTapa;
    let yFront = this.centroY - (this.numeroDeFila - 1) * paso - W;
    let yTapa = yFront - altoTapa;
    let totalFilas = juego ? juego.filas.length : 8;
    let factorAtm = (this.numeroDeFila - 1) / (totalFilas - 1);
    let cHorizonte = color(CONFIG_CUBO.colorHorizonte[0], CONFIG_CUBO.colorHorizonte[1], CONFIG_CUBO.colorHorizonte[2]);

    let esColapsoPlataforma = (juego && juego.resultado == "DERROTA" && juego.detalleResultado == "La plataforma colapsó.");
    let framesColapso = esColapsoPlataforma ? (frameCount - juego.frameDeFin) : 999;

    noStroke();

    for (let columna = 0; columna < this.cantidadColumnas; columna = columna + 1) 
    {
      if (this.bloques[columna] != TIPO_VACIO) 
      {
        let posX = this.centroX - (this.cantidadColumnas * W) / 2 + columna * W;

        let esOscura = (this.bloques[columna] == TIPO_GRIS_OSCURO);
        let esAledaña = false;
        if (!esOscura) 
        {
          if (columna > 0 && this.bloques[columna - 1] == TIPO_GRIS_OSCURO) 
          {
            esAledaña = true;
          }
          if (columna < this.cantidadColumnas - 1 && this.bloques[columna + 1] == TIPO_GRIS_OSCURO) 
          {
            esAledaña = true;
          }
          if (juego) 
          {
            let idxFila = this.numeroDeFila - 1;
            if (idxFila > 0 && juego.filas[idxFila - 1] && juego.filas[idxFila - 1].bloques[columna] == TIPO_GRIS_OSCURO) 
            {
              esAledaña = true;
            }
            if (idxFila < juego.filas.length - 1 && juego.filas[idxFila + 1] && juego.filas[idxFila + 1].bloques[columna] == TIPO_GRIS_OSCURO) 
            {
              esAledaña = true;
            }
          }
        }

        // Vibración de impacto durante la partida
        let distanciaVibra = abs(juego.filaVibra - this.numeroDeFila) + abs(juego.columnaVibra - columna);
        let vibraX = 0;
        let vibraY = 0;
        if (frameCount - juego.frameVibra < 6 && distanciaVibra < 4) 
        {
          let intensidadVibra = 1 - distanciaVibra / 4;
          vibraX = random(-5, 5) * intensidadVibra;
          vibraY = random(-4, 4) * intensidadVibra;
        }

        // Vibración final y desajuste por colapso de la plataforma
        let desajusteX = 0;
        let desajusteY = 0;

        if (esColapsoPlataforma) 
        {
          // Vibración final de una sola vez
          if (framesColapso >= 0 && framesColapso < 35) 
          {
            let intensidadColapso = 1 - framesColapso / 35;
            if (esOscura) 
            {
              vibraX = random(-8, 8) * intensidadColapso;
              vibraY = random(-6, 6) * intensidadColapso;
            } 
            else if (esAledaña) 
            {
              vibraX = random(-5, 5) * intensidadColapso * 0.7;
              vibraY = random(-4, 4) * intensidadColapso * 0.7;
            }
          }

          // Ligero desajuste de posición que persiste hasta reiniciar o presionar Inicio
          let seedCelda = columna * 7.13 + this.numeroDeFila * 13.37;
          let offsetBaseX = sin(seedCelda) * 6;
          let offsetBaseY = cos(seedCelda * 1.5) * 4;

          if (esOscura) 
          {
            desajusteX = offsetBaseX;
            desajusteY = offsetBaseY;
          } 
          else if (esAledaña) 
          {
            desajusteX = offsetBaseX * 0.55;
            desajusteY = offsetBaseY * 0.55;
          }
        }

        let cBase = colorDeTipo(this.bloques[columna]);
        let cBaseAtm = lerpColor(cBase, cHorizonte, factorAtm * 0.45);
        let cFrontal = cBaseAtm;
        let factorBrilloTapa = CONFIG_CUBO.brilloTapa * (1 - factorAtm * 0.35);
        let cTapa = lerpColor(cBaseAtm, color(255), factorBrilloTapa);
        let factorOscuridadLat = CONFIG_CUBO.oscuridadLateral * (1 - factorAtm * 0.35);
        let cLateral = lerpColor(cBaseAtm, color(0), factorOscuridadLat);

        let esExtremoIzq = (columna == this.columnaInicio);
        let esExtremoDer = (columna == this.columnaFin - 1);
        let incLat = CONFIG_CUBO.inclinacionLateral;

        let xTL = posX + vibraX + desajusteX + (esExtremoIzq ? incLat : 0);
        let xTR = posX + W + vibraX + desajusteX - (esExtremoDer ? incLat : 0);
        let xBL = posX + vibraX + desajusteX;
        let xBR = posX + W + vibraX + desajusteX;

        // 1. Cara frontal (cuadrado)
        fill(cFrontal);
        rect(posX + vibraX + desajusteX, yFront + vibraY + desajusteY, W, W);

        // 2. Tapa superior (techo recto al centro, inclinado en celdas laterales finales)
        fill(cTapa);
        quad(xTL, yTapa + vibraY + desajusteY, xTR, yTapa + vibraY + desajusteY, xBR, yFront + vibraY + desajusteY, xBL, yFront + vibraY + desajusteY);

        // 3. Aristas de 1 px
        fill(lerpColor(cTapa, color(255), 0.3));
        rect(xTL, yTapa + vibraY + desajusteY, xTR - xTL, 1);
        if (esExtremoIzq) 
        {
          quad(xBL, yFront + vibraY + desajusteY, xBL + 1, yFront + vibraY + desajusteY, xTL + 1, yTapa + vibraY + desajusteY, xTL, yTapa + vibraY + desajusteY);
        }
        if (esExtremoDer) 
        {
          quad(xBR - 1, yFront + vibraY + desajusteY, xBR, yFront + vibraY + desajusteY, xTR, yTapa + vibraY + desajusteY, xTR - 1, yTapa + vibraY + desajusteY);
        }
        fill(lerpColor(cFrontal, color(0), 0.35));
        rect(posX + vibraX + desajusteX, yFront + W - 1 + vibraY + desajusteY, W, 1);
      }
    }

    // 4. Sombra de contacto de la terraza superior sobre la terraza inferior
    if (this.numeroDeFila < totalFilas) 
    {
      let xInicioFila = this.centroX - (this.cantidadColumnas * W) / 2 + this.columnaInicio * W;
      let xFinFila = this.centroX - (this.cantidadColumnas * W) / 2 + this.columnaFin * W;
      let incLat = CONFIG_CUBO.inclinacionLateral;
      let atenuacionAtm = 1 - 0.25 * (this.numeroDeFila / (totalFilas - 1));

      let dx0 = round(incLat * (1 - 0 / altoTapa));
      fill(0, 0, 0, round(120 * atenuacionAtm));
      rect(xInicioFila + dx0, yTapa, (xFinFila - dx0) - (xInicioFila + dx0), 3);

      let dx1 = round(incLat * (1 - 3 / altoTapa));
      fill(0, 0, 0, round(85 * atenuacionAtm));
      rect(xInicioFila + dx1, yTapa + 3, (xFinFila - dx1) - (xInicioFila + dx1), 3);

      let dx2 = round(incLat * (1 - 6 / altoTapa));
      fill(0, 0, 0, round(50 * atenuacionAtm));
      rect(xInicioFila + dx2, yTapa + 6, (xFinFila - dx2) - (xInicioFila + dx2), 3);

      let dx3 = round(incLat * (1 - 9 / altoTapa));
      fill(0, 0, 0, round(20 * atenuacionAtm));
      rect(xInicioFila + dx3, yTapa + 9, (xFinFila - dx3) - (xInicioFila + dx3), 3);
    }
  }
}
 
//se mueve por filas y columnas (grilla), cambia a Rover si queda atrapado en rojo
class Astronauta 
{
  constructor(columnaInicial_, juego_) 
  {
    this.columna = columnaInicial_;
    this.fila = juego_.obtenerFilaSuperficie(columnaInicial_);
    this.columnaAnterior = this.columna;
    this.filaAnterior = this.fila;
    this.direccion = "ABAJO";
    this.x = 0;
    this.y = 0;
    this.atrapado = false;
    //tipo de bloque que está pisando, para decidir qué traje usar (o seguir como Rover)
    this.tipoPisado = TIPO_GRIS_CLARO;
    this.framesQuieto = 0;
    this.proximoFrameMovimiento = 0;
    this.velocidadMovimiento = 8;
  }

  //método: actualiza movimiento, posición en pantalla y nivel de O2/W
  actualizar(juego_) 
  {
    this.moverse(juego_);
    this.posicionarse(juego_);
    this.actualizarNivel(juego_);
  }

  //método: procesa el input de flechas, en las 4 direcciones (bloqueado si está atrapado)
  moverse(juego_) 
  {
    if (this.atrapado == true) 
    {
      return;
    }

    if (frameCount < this.proximoFrameMovimiento && padPasoUsado == false) 
    {
      return;
    }

    let columnaDeseada = this.columna;
    let filaDeseada = this.fila;

    if (teclaArribaPresionada == true) 
    {
      filaDeseada = this.fila + 1;
      this.direccion = "ARRIBA";
    }
    if (teclaAbajoPresionada == true) 
    {
      filaDeseada = this.fila - 1;
      this.direccion = "ABAJO";
    }
    if (teclaIzquierdaPresionada == true) 
    {
      columnaDeseada = this.columna - 1;
      this.direccion = "IZQUIERDA";
    }
    if (teclaDerechaPresionada == true) 
    {
      columnaDeseada = this.columna + 1;
      this.direccion = "DERECHA";
    }

    if (columnaDeseada == this.columna && filaDeseada == this.fila) 
    {
      return;
    }

    /*toroide vertical: el techo de cada columna es distinto (la pirámide es más angosta 
    arriba). Si el extremo está bloqueado por un meteorito, se busca la primera celda 
    libre desde ese extremo (así un bloqueo puntual no rompe el toroide para siempre)*/
    let filaTechoColumna = juego_.obtenerFilaSuperficie(this.columna);

    if (filaDeseada < 1) 
    {
      filaDeseada = juego_.buscarFilaLibreDesdeExtremo(this.columna, filaTechoColumna, true);
    }
    if (filaDeseada > filaTechoColumna) 
    {
      filaDeseada = juego_.buscarFilaLibreDesdeExtremo(this.columna, filaTechoColumna, false);
    }

    //toda la columna está bloqueada: no hay donde reaparecer, no se mueve
    if (filaDeseada == -1) 
    {
      return;
    }

    /*toroide horizontal: cada fila tiene su propio ancho activo (la pirámide es más angosta 
    arriba). Misma idea que el vertical: si el extremo está bloqueado, se busca la primera 
    celda libre desde ese extremo*/
    let columnaInicioFila = juego_.obtenerColumnaInicioFila(filaDeseada);
    let columnaFinFila = juego_.obtenerColumnaFinFila(filaDeseada);

    if (columnaDeseada < columnaInicioFila) 
    {
      columnaDeseada = juego_.buscarColumnaLibreDesdeExtremo(filaDeseada, columnaInicioFila, 
      columnaFinFila, true);
    }
    if (columnaDeseada >= columnaFinFila) 
    {
      columnaDeseada = juego_.buscarColumnaLibreDesdeExtremo(filaDeseada, columnaInicioFila, 
      columnaFinFila, false);
    }

    //toda la fila está bloqueada: no hay donde reaparecer, no se mueve
    if (columnaDeseada == -1) 
    {
      return;
    }

    let tipoDestino = juego_.obtenerTipoDeCelda(filaDeseada, columnaDeseada);

    //no se puede pisar una celda bloqueada (gris oscuro) ni vacía (fuera de la pirámide)
    if (tipoDestino != TIPO_GRIS_OSCURO && tipoDestino != TIPO_VACIO) 
    {
      this.columna = columnaDeseada;
      this.fila = filaDeseada;
      this.proximoFrameMovimiento = frameCount + this.velocidadMovimiento;
    }
  }

  //método: calcula su posición en pantalla según su fila y columna actuales
  posicionarse(juego_) 
  {
    this.x = juego_.centroXPlataforma - (juego_.cantidadColumnas * juego_.tamañoBloque) / 2 + 
    (this.columna + 0.5) * juego_.tamañoBloque;

    //[CUBO] Asienta al astronauta sobre la tapa superior del cubo
    this.y = juego_.obtenerYFila(this.fila);
  }

  //método: aplica el descuento de O2/W según el bloque pisado y cuánto tiempo lleva ahí
  actualizarNivel(juego_) 
  {
    let tipoActual = juego_.obtenerTipoDeCelda(this.fila, this.columna);
    this.tipoPisado = tipoActual;

    if (this.columna != this.columnaAnterior || this.fila != this.filaAnterior) 
    {
      //nueva pisada
      if (tipoActual == TIPO_GRIS_CLARO) 
      {
        juego_.nivelO2W = juego_.nivelO2W - juego_.cantidadDescuentoNivelGris;
      }
      if (tipoActual == TIPO_ROJO) 
      {
        this.atrapado = false;
        interferenciaActiva = true;
      }

      this.framesQuieto = 0;
      this.columnaAnterior = this.columna;
      this.filaAnterior = this.fila;
    } 
    else 
    {
      //se mantiene en la misma posición: se acumula el descuento cada segundo
      this.framesQuieto = this.framesQuieto + 1;

      //un bloque verde pisado demasiado tiempo se agota (pasa a gris claro) y deja de estabilizar
      if (tipoActual == TIPO_VERDE && this.framesQuieto == juego_.duracionVerdeFrames) 
      {
        juego_.agotarVerde(this.fila, this.columna);
      }

      if (this.framesQuieto % 60 == 0) 
      {
        if (tipoActual == TIPO_GRIS_CLARO) 
        {
          juego_.nivelO2W = juego_.nivelO2W - juego_.cantidadDescuentoNivelGris;
        }
        if (tipoActual == TIPO_ROJO) 
        {
          juego_.nivelO2W = juego_.nivelO2W - juego_.cantidadDescuentoNivelRojo;
        }
      }

      /*Rover queda atrapado un tiempo limitado; después se libera y puede volver a moverse como
      Astronauta*/
      if (this.atrapado == true && this.framesQuieto >= juego_.duracionAtrapadoFrames) 
      {
        this.atrapado = false;
        interferenciaActiva = false;
        this.framesQuieto = 0;
        this.columnaAnterior = this.columna;
        this.filaAnterior = this.fila;
      }
    }

    if (juego_.nivelO2W < 0) 
    {
      juego_.nivelO2W = 0;
    }
  }

  //método: dibuja astronauta o rover según esté atrapado o no
  /*al liberarse sigue como Rover mientras esté sobre el bloque rojo, y recién al moverse cambia 
  al traje del bloque que pisa*/
  dibujar() 
  {
    let esImpactoMeteorito = (juego && juego.resultado == "DERROTA" && juego.detalleResultado == "Un meteorito te impactó directamente.");
    let framesImpacto = esImpactoMeteorito ? (frameCount - juego.frameDeFin) : 0;

    //desvanecimiento total inmediato tras recibir la vibración violenta inicial
    if (esImpactoMeteorito && framesImpacto > 55) 
    {
      return;
    }

    let alfaImpacto = esImpactoMeteorito ? max(0, map(framesImpacto, 8, 55, 1, 0)) : 1;

    //sombra de contacto sobre la superficie, para asentar al personaje en la plataforma
    push();
    if (esImpactoMeteorito) 
    {
      drawingContext.globalAlpha = alfaImpacto;
    }
    noStroke();
    fill(0, 0, 0, 90);
    ellipse(this.x, this.y - 3, 34, 8);
    pop();

    /*vibración violenta si hubo impacto directo de meteorito, o breve si fue impacto cercano*/
    let vibraX = 0;
    let vibraY = 0;

    if (esImpactoMeteorito) 
    {
      //vibración violenta de pocos segundos que va decayendo
      let intensidadViolenta = max(0, 1 - framesImpacto / 80);
      vibraX = random(-14, 14) * intensidadViolenta;
      vibraY = random(-10, 10) * intensidadViolenta;
    } 
    else 
    {
      let distanciaVibra = abs(juego.columnaVibra - this.columna);
      if (frameCount - juego.frameVibra < 8 && distanciaVibra < 4) 
      {
        let intensidadVibra = 1 - distanciaVibra / 4;
        vibraX = random(-3, 3) * intensidadVibra;
        vibraY = random(-2, 2) * intensidadVibra;
      }
    }

    push();
    if (esImpactoMeteorito) 
    {
      drawingContext.globalAlpha = alfaImpacto;
    }
    translate(this.x + vibraX, this.y - 18 + vibraY);
    noStroke();

    if (this.atrapado == true || this.tipoPisado == TIPO_ROJO) 
    {
      //Rover sincronizado con la dirección del movimiento
      //franja, cámaras (sensores) y bandera en el chasis emulando al RoverTito argentino
      fill(200);
      rectMode(CENTER);

      if (this.direccion == "ARRIBA") 
      {
        //vista trasera del rover: franja
        rect(0, 8, 46, 28, 2);
        fill(60);
        circle(-20, 26, 15);
        circle(20, 26, 15);
        fill(150);
        rect(0, 8, 26, 10, 1);
        fill(116, 172, 223);
        rect(0, 16, 46, 4);
      } 
      else if (this.direccion == "ABAJO") 
      {
        //vista frontal del rover: franja y 2 cámaras (sensores)
        rect(0, 8, 46, 28, 2);
        fill(60);
        circle(-20, 26, 15);
        circle(20, 26, 15);
        fill(116, 172, 223);
        rect(0, 12, 46, 5);
        //carcasa de cada cámara con su lente oscura y un brillo chico
        fill(40);
        rect(-9, 1, 13, 10, 2);
        rect(9, 1, 13, 10, 2);
        fill(0);
        circle(-9, 1, 7);
        circle(9, 1, 7);
        fill(116, 172, 223);
        circle(-10, 0, 2);
        circle(8, 0, 2);
      } 
      else if (this.direccion == "IZQUIERDA") 
      {
        //vista lateral izquierda: franja y bandera en el chasis
        rect(0, 8, 58, 28, 2);
        fill(60);
        circle(-23, 26, 15);
        circle(0, 26, 15);
        circle(23, 26, 15);
        fill(116, 172, 223);
        rect(0, 12, 58, 5);
        this.dibujarBandera(10, 2, 10, 8);
      } 
      else 
      {
        //vista lateral derecha (DERECHA): franja (la bandera queda del otro lado)
        rect(0, 8, 58, 28, 2);
        fill(60);
        circle(-23, 26, 15);
        circle(0, 26, 15);
        circle(23, 26, 15);
        fill(116, 172, 223);
        rect(0, 12, 58, 5);
      }
    } 
    else 
    {
      //Astronauta según la dirección del movimiento
      /*en bloques verdes traje naranja con casco blanco y visor negro, en bloques grises traje y 
      casco blancos con visor dorado*/
      let colorTraje = color(255);
      let colorVisor = color(212, 175, 55);
      if (this.tipoPisado == TIPO_VERDE) 
      {
        colorTraje = color(240, 120, 30);
        colorVisor = color(0);
      }

      rectMode(CENTER);

      if (this.direccion == "ARRIBA") 
      {
        //vista de espaldas: todo blanco con tanque de oxígeno como rectángulo simple
        fill(colorTraje);
        rect(0, 16, 28, 43, 3);
        fill(255);
        circle(0, -12, 38);
        //con el traje naranja la espalda queda lisa, sin el tanque
        if (this.tipoPisado != TIPO_VERDE) 
        {
          fill(200);
          rect(0, 16, 18, 28, 2);
        }
      } 
      else if (this.direccion == "IZQUIERDA") 
      {
        //vista de perfil a la izquierda: tanque lateral detrás y visor negro de costado
        //bandera en el brazo izquierdo
        //con el traje naranja el costado queda liso, sin el tanque
        if (this.tipoPisado != TIPO_VERDE) 
        {
          fill(200);
          rect(13, 16, 8, 28, 2);
        }
        fill(colorTraje);
        rect(0, 16, 24, 43, 3);
        fill(255);
        circle(0, -12, 38);
        fill(colorVisor);
        rect(-10, -12, 10, 18, 4);
        this.dibujarBandera(2, 13, 7, 6);
      } 
      else if (this.direccion == "DERECHA") 
      {
        //vista de perfil a la derecha: tanque lateral detrás y visor negro de costado
        //con el traje naranja el costado queda liso, sin el tanque
        if (this.tipoPisado != TIPO_VERDE) 
        {
          fill(200);
          rect(-13, 16, 8, 28, 2);
        }
        fill(colorTraje);
        rect(0, 16, 24, 43, 3);
        fill(255);
        circle(0, -12, 38);
        fill(colorVisor);
        rect(10, -12, 10, 18, 4);
      } 
      else 
      {
        //vista de frente (ABAJO), tal como está originalmente
        fill(colorTraje);
        rect(0, 16, 28, 43, 3);
        fill(255);
        circle(0, -12, 38);
        fill(colorVisor);
        circle(0, -12, 19);
      }
    }

    pop();
  }

  //método: dibuja una bandera argentina chica (celeste, blanco y celeste con sol) centrada en x_, y_
  dibujarBandera(x_, y_, ancho_, alto_) 
  {
    fill(116, 172, 223);
    rect(x_, y_, ancho_, alto_);
    fill(255);
    rect(x_, y_, ancho_, alto_ / 3);
    fill(246, 180, 14);
    circle(x_, y_, alto_ / 4);
  }
}

//cae con rastro, no rebota, se desvía e impacta (o es interceptado) con sonido paneado
class Meteorito 
{
  constructor() 
  {
    this.activo = false;
    this.desviado = false;
    this.velocidadX = 0;
    this.explotando = false;
    this.frameDeExplosion = 0;
    this.x = 0;
    this.y = 0;
    this.velocidadY = 3.5;
    this.radio = 22;

    //rastro: dos arrays paralelos con las posiciones anteriores (en vez de un array de objetos)
    this.rastroX = [];
    this.rastroY = [];
    this.largoRastro = 8;

    //celda puntual (fila y columna) elegida al azar como objetivo, y su "y" en pantalla
    this.filaObjetivo = 0;
    this.columnaObjetivo = 0;
    this.yObjetivo = 0;
  }

  /*método: activa el meteorito eligiendo una celda activa al azar de toda la plataforma 
  (no solo la superficie), así puede golpear bloques interiores también*/
  generar(juego_) 
  {
    this.activo = true;
    this.desviado = false;
    this.velocidadX = 0;
    this.velocidadY = 3.5;

    let celda = juego_.obtenerCeldaActivaAlAzar();
    this.filaObjetivo = celda[0];
    this.columnaObjetivo = celda[1];

    this.x = juego_.centroXPlataforma - (juego_.cantidadColumnas * juego_.tamañoBloque) / 2 + 
    (this.columnaObjetivo + 0.5) * juego_.tamañoBloque;

    this.y = -20;
    //[CUBO] El meteorito impacta sobre la tapa superior del cubo objetivo
    this.yObjetivo = juego_.obtenerYFila(this.filaObjetivo);

    //vacía el rastro reutilizando el mismo array (en vez de crear uno nuevo cada vez)
    this.rastroX.length = 0;
    this.rastroY.length = 0;
  }

  //método: hace descender el meteorito y detecta el impacto contra su celda objetivo
  actualizar(juego_) 
  {
    if (this.activo == false) 
    {
      return;
    }

    this.rastroX.push(this.x);
    this.rastroY.push(this.y);
    if (this.rastroX.length > this.largoRastro) 
    {
      this.rastroX.shift();
      this.rastroY.shift();
    }

    if (this.desviado == true) 
    {
      this.x = this.x + this.velocidadX;
      this.y = this.y + this.velocidadY;

      //cuando sale completamente de la pantalla por los costados o por abajo, se desactiva
      if (this.x < -60 || this.x > 1280 + 60 || this.y > 720 + 60) 
      {
        this.activo = false;
        this.desviado = false;
      }
      return;
    }

    this.y = this.y + this.velocidadY;

    if (this.y >= this.yObjetivo) 
    {
      this.y = this.yObjetivo;
      this.impactar(juego_);
    }
  }

  //método: resuelve el impacto (bloque o personaje), sonido paneado y sin rebote
  impactar(juego_) 
  {
    this.activo = false;
    this.explotando = true;
    this.frameDeExplosion = frameCount;

    let panorama = constrain(map(this.x, 0, 1280, -1, 1), -1, 1);

    if (this.columnaObjetivo == juego_.astronauta.columna && this.filaObjetivo == 
    juego_.astronauta.fila) 
    {
      muerteSer.pan(panorama, 0.05);
      muerteSer.stop();
      muerteSer.play();
      haptic("personaje");
      juego_.resultado = "DERROTA";
      juego_.detalleResultado = "Un meteorito te impactó directamente.";
      juego_.filaVibra = this.filaObjetivo;
      juego_.columnaVibra = this.columnaObjetivo;
      juego_.frameVibra = frameCount;
      juego_.frameDeFin = frameCount;
      volumenMusica = 0.12;
      if (musica.isPlaying() == true) 
      {
        musica.amp(volumenMusica, 0.05);
      }
    } 
    else 
    {
      if (frameCount - frameUltimoSonidoMeteorito >= 4) 
      {
        meteorito.pan(panorama, 0.05);
        reproducirSonido(meteorito, factorVolumenPorDistancia(this.x, this.y, juego_));
        frameUltimoSonidoMeteorito = frameCount;
      }
      juego_.marcarBloqueado(this.filaObjetivo, this.columnaObjetivo);
      haptic("plataforma");
    }
  }

  //método: el meteorito es desviado hacia los costados de la pantalla por un disparo, antes de impactar
  interceptar() 
  {
    this.desviado = true;

    //si está en la mitad izquierda se desvía a la izquierda, y si está en la derecha a la derecha
    if (this.x < 640) 
    {
      this.velocidadX = -8;
    } 
    else 
    {
      this.velocidadX = 8;
    }

    this.velocidadY = 2;

    let panorama = constrain(map(this.x, 0, 1280, -1, 1), -1, 1);
    interceptar.pan(panorama, 0.05);
    reproducirSonido(interceptar, factorVolumenPorDistancia(this.x, this.y, juego));
    haptic("desvio");
  }

  //método: dibuja el rastro, el meteorito activo, y la explosión si corresponde
  dibujar() 
  {
    if (this.activo == true) 
    {
      push();
      noStroke();

      /*sombra en la celda objetivo: crece y se oscurece a medida que el meteorito se acerca, 
      así se lee la profundidad y se anticipa dónde va a caer (no cambia la caída)*/
      if (this.desviado == false) 
      {
        let cercania = constrain(map(this.y, -20, this.yObjetivo, 0, 1), 0, 1);
        fill(0, 0, 0, 30 + cercania * 90);
        ellipse(this.x, this.yObjetivo - 3, 10 + cercania * 26, 3 + cercania * 6);
      }

      /*el alfa de cada segmento del rastro depende de su posición en la cola y cambia todo 
      el tiempo, así que se dibuja directo con el contexto nativo (mismo criterio que 
      estrellas/nebulosa) para no alocar un p5.Color nuevo por segmento y por frame*/
      drawingContext.fillStyle = "rgb(255, 170, 60)";
      for (let i = 0; i < this.rastroX.length; i = i + 1) 
      {
        let alfa = map(i, 0, this.rastroX.length, 20, 140);
        drawingContext.globalAlpha = alfa / 255;
        drawingContext.beginPath();
        drawingContext.arc(this.rastroX[i], this.rastroY[i], this.radio * 0.3, 0, TWO_PI);
        drawingContext.fill();
      }
      drawingContext.globalAlpha = 1;

      fill(255, 170, 60);
      circle(this.x, this.y, this.radio);
      fill(200, 120, 40);
      circle(this.x - 4, this.y - 3, this.radio * 0.3);
      pop();
    }

    if (this.explotando == true) 
    {
      let framesDesdeExplosion = frameCount - this.frameDeExplosion;

      if (framesDesdeExplosion < 15) 
      {
        push();
        noFill();
        stroke(255, 200, 150, map(framesDesdeExplosion, 0, 15, 255, 0));
        strokeWeight(3);
        circle(this.x, this.y, framesDesdeExplosion * 4);
        pop();
      } 
      else 
      {
        this.explotando = false;
      }
    }
  }
}

//emerge de un lado, sube en arco por encima de la plataforma y decae del otro lado
class Satelite
{
  constructor() 
  {
    this.anchoPantalla = 1280;
    this.yBase = 630;
    this.alturaArco = 350;
    this.duracionEnFrames = 900;
  }

  /*método: dibuja el satélite según los frames transcurridos desde que arrancó la partida achicándose 
  hacia el horizonte y agrandándose hacia la pantalla*/
  dibujar(framesTranscurridos_) 
  {
    let fase = framesTranscurridos_ % this.duracionEnFrames;
    let progreso = fase / this.duracionEnFrames;

    let x = map(progreso, 0, 1, -60, this.anchoPantalla + 60);
    let y = this.yBase - sin(progreso * PI) * this.alturaArco;
    let factorTamaño = 1 - sin(progreso * PI) * 0.4;

    push();
    translate(x, y);
    scale(factorTamaño);
    noStroke();
    fill(255);
    rectMode(CENTER);

    //paneles, mismo tamaño a cada lado
    rect(-16, 0, 20, 8);
    rect(16, 0, 20, 8);
    //cuerpo central, perpendicular a los paneles y más corto que la suma de ambos
    rect(0, 0, 10, 16);
    pop();
  }
}

//cruza una sola vez, aproximadamente a mitad de partida y anuncia el aumento de meteoritos
class Sonda
{
  constructor() 
  {
    this.anchoPantalla = 1280;
    this.y = 160;
    this.duracionEnFrames = 90;
    //cruza a mitad de partida: 30 segundos de 60 = frame 1800
    this.frameInicioSonda = 1800;
  }

  //método: dibuja la sonda solo dentro de su ventana de cruce
  dibujar(framesTranscurridos_) 
  {
    if (framesTranscurridos_ < this.frameInicioSonda) 
    {
      return;
    }

    let framesDesdeQueArranco = framesTranscurridos_ - this.frameInicioSonda;

    if (framesDesdeQueArranco > this.duracionEnFrames) 
    {
      return;
    }

    let progreso = framesDesdeQueArranco / this.duracionEnFrames;
    let x = map(progreso, 0, 1, -30, this.anchoPantalla + 30);

    push();
    noStroke();
    fill(255);
    circle(x, this.y, 14);

    stroke(255, 255, 255, 100);
    strokeWeight(2);
    line(x - 20, this.y, x - 6, this.y);
    pop();
  }
}

//Funciones auxiliares

//[CUBO] Inicializa el buffer offscreen para pre-renderizar los cubos sólidos
function crearBufferPlataforma() 
{
  bufferPlataforma = createGraphics(width, height);
  bufferPlataforma.pixelDensity(pixelDensity());
}

//[CUBO] Pre-renderiza la pirámide de cubos pseudo-3D sólidos en la capa cacheada
function generarPlataformaCubo() 
{
  if (!bufferPlataforma || !juego || !juego.filas || juego.filas.length == 0) 
  {
    return;
  }

  bufferPlataforma.clear();
  bufferPlataforma.noStroke();

  let filas = juego.filas;
  let totalFilas = filas.length;
  let W = juego.tamañoBloque;
  let Ncols = juego.cantidadColumnas;
  let centroX = juego.centroXPlataforma;
  let centroY = juego.centroYPlataforma;

  let altoTapa = round(W * CONFIG_CUBO.altoTapa);
  let paso = W + altoTapa;
  let grosorSombra = CONFIG_CUBO.grosorSombra;
  let alphaSombra = CONFIG_CUBO.alphaSombra;
  let cHorizonte = color(CONFIG_CUBO.colorHorizonte[0], CONFIG_CUBO.colorHorizonte[1], CONFIG_CUBO.colorHorizonte[2]);

  //[CUBO] Orden de dibujado: de la fila más lejana (arriba) a la más cercana (abajo)
  for (let k = totalFilas; k >= 1; k = k - 1) 
  {
    let f = filas[k - 1];
    let yFront = centroY - (k - 1) * paso - W;
    let yTapa = yFront - altoTapa;

    //Perspectiva atmosférica por fila (0 = más cercana, 1 = más lejana)
    let factorAtm = (k - 1) / (totalFilas - 1);

    //[CUBO] Dentro de cada fila, de izquierda a derecha
    for (let col = 0; col < Ncols; col = col + 1) 
    {
      let tipo = f.bloques[col];
      if (tipo == TIPO_VACIO) 
      {
        continue;
      }

      let posX = centroX - (Ncols * W) / 2 + col * W;
      let cBase = colorDeTipo(tipo);

      //Color base atenuado con perspectiva atmosférica hacia colorHorizonte
      let cBaseAtm = lerpColor(cBase, cHorizonte, factorAtm * 0.45);

      //Tono frontal (color base de tono medio)
      let cFrontal = cBaseAtm;

      //Tono tapa superior: el más claro (+18–25% de luminosidad hacia blanco)
      let factorBrilloTapa = CONFIG_CUBO.brilloTapa * (1 - factorAtm * 0.35);
      let cTapa = lerpColor(cBaseAtm, color(255), factorBrilloTapa);

      //Tono lateral: más oscuro (-20–25% de luminosidad hacia negro)
      let factorOscuridadLat = CONFIG_CUBO.oscuridadLateral * (1 - factorAtm * 0.35);
      let cLateral = lerpColor(cBaseAtm, color(0), factorOscuridadLat);

      let esExtremoIzq = (col == f.columnaInicio);
      let esExtremoDer = (col == f.columnaFin - 1);
      let incLat = CONFIG_CUBO.inclinacionLateral;

      let xTL = posX + (esExtremoIzq ? incLat : 0);
      let xTR = posX + W - (esExtremoDer ? incLat : 0);
      let xBL = posX;
      let xBR = posX + W;

      //1. CARA FRONTAL: cuadrado, de frente, sin inclinación
      bufferPlataforma.fill(cFrontal);
      bufferPlataforma.rect(posX, yFront, W, W);

      //2. TAPA SUPERIOR: techo recto al centro, inclinado en celdas laterales finales
      bufferPlataforma.fill(cTapa);
      bufferPlataforma.quad(xTL, yTapa, xTR, yTapa, xBR, yFront, xBL, yFront);

      //3. ARISTAS: 1 px más clara en borde superior de la tapa y 1 px más oscura en base frontal (sin contornos negros)
      let cAristaTapa = lerpColor(cTapa, color(255), 0.3);
      bufferPlataforma.fill(cAristaTapa);
      bufferPlataforma.rect(xTL, yTapa, xTR - xTL, 1);
      if (esExtremoIzq) 
      {
        bufferPlataforma.quad(xBL, yFront, xBL + 1, yFront, xTL + 1, yTapa, xTL, yTapa);
      }
      if (esExtremoDer) 
      {
        bufferPlataforma.quad(xBR - 1, yFront, xBR, yFront, xTR, yTapa, xTR - 1, yTapa);
      }

      let cAristaBase = lerpColor(cFrontal, color(0), 0.35);
      bufferPlataforma.fill(cAristaBase);
      bufferPlataforma.rect(posX, yFront + W - 1, W, 1);
    }

    //4. SOMBRA DE CONTACTO:
    //Dibujada DESPUÉS de la tapa de la terraza inferior (fila k) y ANTES de la siguiente,
    //4 franjas de 3 px (12 px total) con alpha 120, 85, 50 y 20 alineadas con el borde de la tapa inferior
    if (k < totalFilas) 
    {
      let xInicioFila = centroX - (Ncols * W) / 2 + f.columnaInicio * W;
      let xFinFila = centroX - (Ncols * W) / 2 + f.columnaFin * W;
      let incLat = CONFIG_CUBO.inclinacionLateral;

      //Atenuación atmosférica: reduce el alpha solo un 25% en las terrazas lejanas
      let atenuacionAtm = 1 - 0.25 * (k / (totalFilas - 1));

      let dx0 = round(incLat * (1 - 0 / altoTapa));
      bufferPlataforma.fill(0, 0, 0, round(120 * atenuacionAtm));
      bufferPlataforma.rect(xInicioFila + dx0, yTapa, (xFinFila - dx0) - (xInicioFila + dx0), 3);

      let dx1 = round(incLat * (1 - 3 / altoTapa));
      bufferPlataforma.fill(0, 0, 0, round(85 * atenuacionAtm));
      bufferPlataforma.rect(xInicioFila + dx1, yTapa + 3, (xFinFila - dx1) - (xInicioFila + dx1), 3);

      let dx2 = round(incLat * (1 - 6 / altoTapa));
      bufferPlataforma.fill(0, 0, 0, round(50 * atenuacionAtm));
      bufferPlataforma.rect(xInicioFila + dx2, yTapa + 6, (xFinFila - dx2) - (xInicioFila + dx2), 3);

      let dx3 = round(incLat * (1 - 9 / altoTapa));
      bufferPlataforma.fill(0, 0, 0, round(20 * atenuacionAtm));
      bufferPlataforma.rect(xInicioFila + dx3, yTapa + 9, (xFinFila - dx3) - (xInicioFila + dx3), 3);
    }
  }
}

/*cache de los colores de cada tipo de bloque: se crean una única vez (acá abajo), en vez de 
instanciar un p5.Color nuevo por bloque en cada frame dentro de colorDeTipo()*/
let coloresBloques = {};

function inicializarColoresBloques() 
{
  coloresBloques[TIPO_ROJO] = color(200, 70, 50);
  coloresBloques[TIPO_VERDE] = color(70, 180, 100);
  coloresBloques[TIPO_GRIS_CLARO] = color(210, 210, 218);
  coloresBloques[TIPO_GRIS_OSCURO] = color(55, 50, 48);
  coloresBloques[TIPO_VACIO] = color(0, 0, 0, 0);
}

/*cache de los colores por defecto de los botones: se crean una única vez para no 
instanciar un p5.Color nuevo por botón en cada frame dentro de dibujarBoton()*/
let colorNegroBoton;
let colorBlancoBoton;

function inicializarColoresBotones() 
{
  colorNegroBoton = color(0);
  colorBlancoBoton = color(255);
}

//devuelve el color de relleno según el tipo de bloque (cacheado, ver inicializarColoresBloques)
function colorDeTipo(tipo_) 
{
  return coloresBloques[tipo_];
}

/*dibuja un botón rectangular centrado en x_, y_. colorFondo_ y colorTexto_ son opcionales: 
si no se pasan, el botón queda como siempre (fondo negro, letras blancas)*/
function dibujarBoton(txt_, x_, y_, ancho_, alto_, colorFondo_, colorTexto_) 
{
  if (colorFondo_ == undefined) 
  {
    colorFondo_ = colorNegroBoton;
  }
  if (colorTexto_ == undefined) 
  {
    colorTexto_ = colorBlancoBoton;
  }

  push();
  translate(x_, y_);

  if(mouseOverRect(x_, y_, ancho_, alto_)) 
  {
    scale(1.03);
  }

  fill(colorFondo_);
  stroke(255, 255, 255, 40);
  strokeWeight(1);
  rectMode(CENTER);
  rect(0, 0, ancho_, alto_, 6);
  textFont(fuenteBoton);
  textAlign(CENTER, CENTER);
  fill(colorTexto_);
  textSize(16);
  text(txt_, 0, 1);
  pop();
}

/*prende o apaga la pantalla completa pidiéndosela al canvas directamente (no a toda la 
página, que traía consigo elementos como el título de la pestaña) y estirándolo para 
que cubra toda la pantalla sin franjas negras*/
function alternarPantallaCompleta() 
{
  if (document.fullscreenElement) 
  {
    document.exitFullscreen();
  } 
  else if (esTelefono() == true)
  {
    document.querySelector("#game-wrapper").requestFullscreen();
  }
  else 
  {
    document.querySelector("#game-wrapper").requestFullscreen();
    lienzo.elt.style.width = "100vw";
    lienzo.elt.style.height = "100vh";
  }
}

/*dibuja un ícono cuadrado tipo toggle (música o pantalla completa), centrado en x_, y_,
con el mismo efecto de agrandado al pasar el mouse que los botones*/
function dibujarToggle(icono_, x_, y_, tamaño_) 
{
  push();
  translate(x_, y_);

  if (mouseOverRect(x_, y_, tamaño_, tamaño_)) 
  {
    scale(1.1);
  }

  imageMode(CENTER);
  image(icono_, 0, 0, tamaño_, tamaño_);
  pop();
}

//devuelve true si coincide la coordenada del mouse con zona rect
function mouseOverRect(x_centro_, y_centro_, ancho_, alto_) 
{
  return (mouseX > x_centro_-ancho_/2 && mouseX < x_centro_+ancho_/2 &&
  mouseY > y_centro_-alto_/2 && mouseY < y_centro_+alto_/2);
}

//lista de oraciones con íconos e instrucciones, inicializada una sola vez en setup()
let listaInstrucciones = [];

function inicializarInstrucciones() 
{
  listaInstrucciones = 
  [
    /*movimiento.png, telescopio.png y auris.png no son cuadradas (más anchas que altas): respetarProporcion 
    hace que se dibujen con su proporción real en vez de aplastadas en un cuadrado*/
    { icono: astroIcono, titulo: "Movimiento", 
    texto: esTelefono() ? "Usá los pads para mover al astronauta/rover." : 
    "Usá las flechas o las teclas (W,A,S,D) para mover al astronauta/rover.", respetarProporcion: true },
    { icono: miraIcono, titulo: "Disparo", 
    texto: esTelefono() ? "Mové la mira con el dedo y mantené presionado para disparar en ráfaga." : 
    "Mové la mira con el mouse y mantené click para disparar en ráfaga.", respetarProporcion: true },
    { icono: alertaIcono, titulo: "Bloques peligrosos", 
    texto: "Evitá los bloques rojos y grises: consumen O2/W." },
    { icono: saludIcono, titulo: "Bloques verdes", 
    texto: "Estabilizan tu O2/W." },
    { icono: meteoritoIcono, titulo: "Meteoritos", 
    texto: "Son letales si te tocan y pueden colapsar la plataforma." },
    { icono: relojIcono, titulo: "Objetivo", 
    texto: "Sobreviví 60 segundos con O2/W por encima de cero." },
    { icono: aurisIcono, titulo: "Opcional", 
    texto: "Se recomienda usar auriculares para una mejor experiencia.", respetarProporcion: true, escala: 0.72 }
  ];

  if (esTelefono() == true && typeof navigator.vibrate == "function")
  {
    listaInstrucciones.push({ titulo: "Vibración", texto: TEXTO_NOTA_VIBRACION, alternarVibracion: true });
  }
}

/*cuadro de INSTRUCCIONES: a diferencia de dibujarCuadro() (que centra todo el bloque de texto), 
acá cada instrucción lleva su ícono y título en una línea y la explicación en la línea de abajo, 
alineada con el título*/
function dibujarCuadroInstrucciones() 
{
  let margen = 24;
  let separacionLineas = 24;
  let altoInstruccion = 60;
  let altoLinea = 22;
  let tamañoIcono = 32;

  /*el ancho del cuadro se ajusta al título o explicación más larga, así el margen lateral 
  derecho queda igual al izquierdo y al vertical (margen)*/
  push();
  textSize(18);
  let anchoContenido = 0;
  for (let i = 0; i < listaInstrucciones.length; i = i + 1) 
  {
    textFont(fuenteBoton);
    let anchoTitulo = textWidth(listaInstrucciones[i].titulo);
    if (listaInstrucciones[i].alternarVibracion) 
    {
      textFont(fuenteCuadro);
      let anchoPista = max(textWidth(PISTA_VIBRACION_ENCENDER), textWidth(PISTA_VIBRACION_APAGAR));
      anchoTitulo = anchoTitulo + 8 + anchoPista;
    }
    anchoContenido = max(anchoContenido, anchoTitulo);
    textFont(fuenteCuadro);
    anchoContenido = max(anchoContenido, textWidth(listaInstrucciones[i].texto));
  }
  pop();
  anchoContenido = ceil(anchoContenido);

  let ancho = margen + tamañoIcono + 14 + anchoContenido + margen;
  let alto = margen * 2 + (listaInstrucciones.length - 1) * altoInstruccion + separacionLineas + altoLinea;

  push();
  translate(640, 324);
  fill(0, 0, 0, 230);
  stroke(255, 255, 255, 40);
  strokeWeight(1);
  rectMode(CENTER);
  rect(0, 0, ancho, alto, 6);
  /*vuelve a CORNER: text() con ancho también usa el rectMode vigente, y con CENTER
  tomaba xTexto como el centro de la caja de texto en vez de como borde izquierdo*/
  rectMode(CORNER);

  let xIcono = -ancho/2 + margen;
  let xTexto = xIcono + tamañoIcono + 14;
  let anchoTexto = ancho/2 - margen - xTexto;
  let yCursor = -alto/2 + margen;

  textFont(fuenteCuadro);
  textAlign(LEFT, TOP);
  fill(255);
  textSize(18);
  textLeading(34);
  imageMode(CORNER);

  for (let i = 0; i < listaInstrucciones.length; i = i + 1) 
  {
    let instruccion = listaInstrucciones[i];
    let esAlternarVibracion = (instruccion.alternarVibracion == true);
    let icono = instruccion.icono;
    let texto = instruccion.texto;
    if (esAlternarVibracion == true)
    {
      icono = vibracionActiva ? hapticaApagarIcono : hapticaEncenderIcono;
    }
    let anchoIcono = tamañoIcono;
    let altoIcono = tamañoIcono;
    if (instruccion.respetarProporcion && icono.height > 0) 
    {
      //se achican un poco porque su dibujo ocupa casi todo el alto de la imagen y se veían más grandes
      altoIcono = tamañoIcono * (instruccion.escala || 0.8);
      anchoIcono = altoIcono * icono.width / icono.height;
    }
    //centrado sobre el mismo eje que los íconos de 32 px y a la altura del título
    let xIconoCentrado = xIcono - (anchoIcono - tamañoIcono) / 2;
    let yIcono = yCursor + altoLinea / 2 - altoIcono / 2;
    if (esAlternarVibracion == true)
    {
      let xCentroBoton = xIcono + tamañoIcono / 2;
      let yCentroBoton = yCursor + altoLinea / 2;
      vibracionBotonX = 640 + xCentroBoton;
      vibracionBotonY = 324 + yCentroBoton;
    }
    image(icono, xIconoCentrado, yIcono, anchoIcono, altoIcono);
    if (icono == miraIcono) 
    {
      push();
      stroke(255);
      strokeWeight(1);
      line(xIconoCentrado + anchoIcono * 0.28, yIcono + altoIcono / 2,
      xIconoCentrado + anchoIcono * 0.47, yIcono + altoIcono / 2);
      line(xIconoCentrado + anchoIcono * 0.53, yIcono + altoIcono / 2,
      xIconoCentrado + anchoIcono * 0.72, yIcono + altoIcono / 2);
      pop();
    }
    describe(icono.description);

    textFont(fuenteBoton);
    text(instruccion.titulo, xTexto, yCursor);
    if (esAlternarVibracion == true) 
    {
      let pista = (icono == hapticaApagarIcono) ? PISTA_VIBRACION_APAGAR : PISTA_VIBRACION_ENCENDER;
      let xPista = xTexto + textWidth(instruccion.titulo) + 8;
      textFont(fuenteCuadro);
      fill(255);
      text(pista, xPista, yCursor);
    }

    textFont(fuenteCuadro);
    text(texto, xTexto, yCursor + separacionLineas);
    yCursor = yCursor + altoInstruccion;
  }
  pop();
}

//dibuja un cuadro de texto con esquinas redondeadas de 6 px
function dibujarCuadro(txt_, x_, y_, ancho_, alto_, interlineado_)  
{
  push();
  translate(x_, y_);
  fill(0, 0, 0, 230);
  stroke(255, 255, 255, 40);
  strokeWeight(1);
  rectMode(CENTER);
  rect(0, 0, ancho_, alto_, 6);

  textFont(fuenteCuadro);
  textAlign(CENTER, CENTER);
  fill(255);
  textSize(18);
  textLeading(interlineado_ || 34);
  text(txt_, 0, 0, ancho_-60);
  pop();
}

/*dibuja el ícono de moneda justo después de una línea de texto centrada en x_ (mide el ancho 
de la línea con la misma fuente y tamaño que usa dibujarCuadro())*/
function dibujarMoneda(linea_, x_, y_) 
{
  let tamañoIcono = 32;

  push();
  textFont(fuenteCuadro);
  textSize(18);
  imageMode(CORNER);
  /*recorta los márgenes transparentes de moneda.png (la moneda ocupa solo el centro de la imagen), 
  y la dibuja con el mismo tamaño y modo que los íconos de INSTRUCCIONES*/
  image(monedaIcono, x_ + textWidth(linea_)/2 + 12, y_ - tamañoIcono/2, tamañoIcono, tamañoIcono, 
  MONEDA_RECORTE.x, MONEDA_RECORTE.y, MONEDA_RECORTE.w, MONEDA_RECORTE.h);
  pop();
}

/*dibuja el puntero personalizado, tipo mira telescópica con halo 
(color de acento saturado para distinguirse de los bloques blancos)*/
function dibujaPuntero() 
{
  if (esTelefonoHorizontal() == false && esTelefonoVertical() == false) 
  {
    miraX = mouseX;
    miraY = mouseY;
  }

  if (esTelefonoHorizontal() == true)
  {
    miraX = aimX;
    miraY = aimY;
  }

  let diametroHalo = 40;
  let diametroCentro = 14;
  if (esTelefonoHorizontal() == true) 
  {
    let escala = factorEscalaCanvas();
    diametroHalo = MIRA_TAMANO_PANTALLA * escala;
    if (diametroHalo < 24 * escala) 
    {
      diametroHalo = 24 * escala;
    }
    diametroCentro = diametroHalo * 0.35;
  }

  push();
  noFill();
  stroke(255, 100, 50, 220);
  strokeWeight(3);
  ellipse(miraX, miraY, diametroHalo, diametroHalo);

  noStroke();
  fill(255, 120, 60, 230);
  ellipse(miraX, miraY, diametroCentro, diametroCentro);
  pop();
}

//Verifica si el click cayó sobre un botón y cambia el estado
function chequearClick(x_, y_, ancho_, alto_, estadoDestino_)
{
  if(mouseOverRect(x_, y_, ancho_, alto_)) 
  {
    haptic("ui");
    estado = estadoDestino_;
  }
}

//elimina por única vez la clave vieja de puntajes de localStorage
function limpiarPuntajesViejos() 
{
  try 
  {
    if (localStorage.getItem(CLAVE_PUNTAJES) != null) 
    {
      localStorage.removeItem(CLAVE_PUNTAJES);
    }
  } 
  catch (error) {}
}

//genera y cachea la URL recortada del ícono de moneda reutilizando MONEDA_RECORTE
function obtenerUrlIconoMoneda() 
{
  if (urlIconoMoneda != "") 
  {
    return urlIconoMoneda;
  }
  if (!monedaIcono || monedaIcono.width <= 0) 
  {
    return "";
  }
  try 
  {
    let lienzoRecorte = createGraphics(64, 64);
    lienzoRecorte.image(monedaIcono, 0, 0, 64, 64, 
    MONEDA_RECORTE.x, MONEDA_RECORTE.y, MONEDA_RECORTE.w, MONEDA_RECORTE.h);
    urlIconoMoneda = lienzoRecorte.elt.toDataURL();
    lienzoRecorte.remove();
  } 
  catch (error) {}
  return urlIconoMoneda;
}

//arma el top 3 global únicamente desde umbral_perfiles (un puesto por perfil)
function obtenerTop3Puntajes() 
{
  let perfiles = obtenerPerfiles();
  let conRecord = [];

  for (let i = 0; i < perfiles.length; i = i + 1) 
  {
    let p = perfiles[i];
    if (p.record != null && p.record > 0) 
    {
      conRecord.push(p);
    }
  }

  conRecord.sort(function(a_, b_) 
  {
    /*orden por promedio de mayor a menor; ante promedios iguales prevalece el primero en ingresar 
    (menor recordTimestamp) y solo es reemplazado por un promedio estrictamente mayor*/
    if (b_.record != a_.record) 
    {
      return b_.record - a_.record;
    }
    return (a_.recordTimestamp || 0) - (b_.recordTimestamp || 0);
  });

  return conRecord.slice(0, 3);
}

//devuelve la posición (0, 1 o 2) de un perfil en el top 3 global, o -1 si no entró
function obtenerPuestoEnTop3(idPerfil_) 
{
  let top3 = obtenerTop3Puntajes();
  for (let i = 0; i < top3.length; i = i + 1) 
  {
    if (top3[i].id == idPerfil_) 
    {
      return i;
    }
  }
  return -1;
}

//restaura el audio, filtros y plataforma al salir de una partida finalizada
function limpiarEstadoFinPartida() 
{
  interferenciaActiva = false;
  volumenMusica = 0.24;
  if (musica.isPlaying() == true) 
  {
    musica.amp(volumenMusica, 0.1);
  }
  pesoGris = 0;
  pesoRojo = 0;
  pesoVerde = 1;
  compensacionGrisActual = 1;
  if (gananciaMusica) 
  {
    gananciaMusica.amp(1, 0.05);
  }
  if (filtroPasaAltos && filtroPasaBajos) 
  {
    filtroPasaAltos.freq(AUDIO_CONFIG.limpioHp, 0.05);
    filtroPasaBajos.freq(AUDIO_CONFIG.limpioLp, 0.05);
  }
  if (ruidoInterferencia) 
  {
    ruidoInterferencia.amp(0, 0.05);
  }
  limpiarSintesisAudio();
  if (juego) 
  {
    juego.resultado = "";
  }
  generarPlataformaCubo();
}

//completa con un cero adelante si el número es menor a 10
function formatearDosDigitos(numero_) 
{
  return numero_ < 10 ? "0" + numero_ : "" + numero_;
}

//devuelve la fecha en formato dd/mm/aaaa
function formatearFechaActual(fecha_) 
{
  return formatearDosDigitos(fecha_.getDate()) + "/" + 
  formatearDosDigitos(fecha_.getMonth() + 1) + "/" + fecha_.getFullYear();
}

//devuelve la hora en formato de 24 horas HH:MM
function formatearHora24(fecha_) 
{
  return formatearDosDigitos(fecha_.getHours()) + ":" + formatearDosDigitos(fecha_.getMinutes());
}

//autocompleta las barras "/" mientras el usuario escribe dd/mm/aaaa
function autoCompletarFechaNacimiento(input_, esBorrado_) 
{
  let digitos = input_.value.replace(/\D/g, "").slice(0, 8);
  let salida = "";

  if (digitos.length <= 2) 
  {
    salida = digitos;
    if (digitos.length == 2 && esBorrado_ == false) 
    {
      salida = salida + "/";
    }
  } 
  else if (digitos.length <= 4) 
  {
    salida = digitos.slice(0, 2) + "/" + digitos.slice(2);
    if (digitos.length == 4 && esBorrado_ == false) 
    {
      salida = salida + "/";
    }
  } 
  else 
  {
    salida = digitos.slice(0, 2) + "/" + digitos.slice(2, 4) + "/" + digitos.slice(4);
  }

  input_.value = salida;
}

//calcula la fecha límite de nacimiento desde la fecha actual restando una cantidad de años
function obtenerFechaLimiteEdad(hoySinHora_, anios_) 
{
  let anioLimite = hoySinHora_.getFullYear() - anios_;
  let mes = hoySinHora_.getMonth();
  let dia = hoySinHora_.getDate();
  let fechaLimite = new Date(anioLimite, mes, dia);
  if (fechaLimite.getMonth() != mes) 
  {
    fechaLimite = new Date(anioLimite, mes + 1, 0);
  }
  return fechaLimite;
}

//valida formato dd/mm/aaaa, fecha real y rango de edad (devuelve mensaje de error o "")
function validarFecha(fechaTexto_) 
{
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(fechaTexto_) == false) 
  {
    return "Ingresá una fecha válida (dd/mm/aaaa).";
  }

  let partes = fechaTexto_.split("/");
  let dia = parseInt(partes[0], 10);
  let mes = parseInt(partes[1], 10);
  let anio = parseInt(partes[2], 10);
  let ahora = new Date();
  let hoySinHora = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());

  if (mes < 1 || mes > 12 || dia < 1) 
  {
    return "Ingresá una fecha válida (dd/mm/aaaa).";
  }

  let fecha = new Date(anio, mes - 1, dia);
  if (fecha.getFullYear() != anio || fecha.getMonth() != mes - 1 || fecha.getDate() != dia) 
  {
    return "Ingresá una fecha real (dd/mm/aaaa).";
  }

  if (fecha > hoySinHora) 
  {
    return "La fecha de nacimiento no puede ser futura.";
  }

  let fechaDesde = obtenerFechaLimiteEdad(hoySinHora, EDAD_MAXIMA);
  if (fecha < fechaDesde) 
  {
    return "La edad máxima es " + EDAD_MAXIMA + " años (nacimiento desde el " + 
    formatearFechaActual(fechaDesde) + ")";
  }

  let fechaHasta = obtenerFechaLimiteEdad(hoySinHora, EDAD_MINIMA);
  if (fecha > fechaHasta) 
  {
    return "La edad mínima es " + EDAD_MINIMA + " años (nacimiento hasta el " + 
    formatearFechaActual(fechaHasta) + ")";
  }

  return "";
}

//calcula la edad actual en años a partir de dd/mm/aaaa
function calcularEdad(fechaTexto_) 
{
  if (validarFecha(fechaTexto_) != "") 
  {
    return null;
  }

  let partes = fechaTexto_.split("/");
  let dia = parseInt(partes[0], 10);
  let mes = parseInt(partes[1], 10);
  let anio = parseInt(partes[2], 10);
  let hoy = new Date();
  let edad = hoy.getFullYear() - anio;
  let mesActual = hoy.getMonth() + 1;
  let diaActual = hoy.getDate();

  if (mesActual < mes || (mesActual == mes && diaActual < dia)) 
  {
    edad = edad - 1;
  }

  return edad;
}

//lee los perfiles guardados en localStorage
function obtenerPerfiles() 
{
  try 
  {
    let datos = localStorage.getItem(CLAVE_PERFILES);
    if (!datos) 
    {
      return [];
    }
    let lista = JSON.parse(datos);
    if (!Array.isArray(lista)) 
    {
      return [];
    }
    return lista;
  } 
  catch (error) 
  {
    return [];
  }
}

//guarda la lista completa de perfiles en localStorage
function guardarPerfiles(lista_) 
{
  try 
  {
    localStorage.setItem(CLAVE_PERFILES, JSON.stringify(lista_));
  } 
  catch (error) {}
}

//busca un perfil por su identificador único
function obtenerPerfilPorId(id_) 
{
  let lista = obtenerPerfiles();
  for (let i = 0; i < lista.length; i = i + 1) 
  {
    if (lista[i].id == id_) 
    {
      return lista[i];
    }
  }
  return null;
}

//lee y guarda el identificador del último perfil usado
function obtenerUltimoPerfilId() 
{
  try 
  {
    return localStorage.getItem(CLAVE_ULTIMO_PERFIL) || "";
  } 
  catch (error) 
  {
    return "";
  }
}

function guardarUltimoPerfilId(id_) 
{
  try 
  {
    localStorage.setItem(CLAVE_ULTIMO_PERFIL, id_);
  } 
  catch (error) {}
}

//crea un perfil nuevo sin récord previo y lo guarda en localStorage
function crearPerfil(nombre_, fechaNacimiento_) 
{
  let lista = obtenerPerfiles();
  let nuevoPerfil = 
  {
    id: Date.now() + "_" + floor(random(1000, 9999)),
    nombre: nombre_,
    fechaNacimiento: fechaNacimiento_,
    record: null,
    recordFecha: "",
    recordHora: "",
    recordDatos: null
  };
  lista.push(nuevoPerfil);
  guardarPerfiles(lista);
  return nuevoPerfil;
}

//actualiza nombre y fecha de nacimiento de un perfil existente
function editarPerfil(id_, nombre_, fechaNacimiento_) 
{
  let lista = obtenerPerfiles();
  for (let i = 0; i < lista.length; i = i + 1) 
  {
    if (lista[i].id == id_) 
    {
      lista[i].nombre = nombre_;
      lista[i].fechaNacimiento = fechaNacimiento_;
    }
  }
  guardarPerfiles(lista);
}

//elimina un perfil de localStorage
function eliminarPerfilPorId(id_) 
{
  let lista = obtenerPerfiles();
  let filtrados = [];
  for (let i = 0; i < lista.length; i = i + 1) 
  {
    if (lista[i].id != id_) 
    {
      filtrados.push(lista[i]);
    }
  }
  guardarPerfiles(filtrados);

  if (obtenerUltimoPerfilId() == id_) 
  {
    guardarUltimoPerfilId(filtrados.length > 0 ? filtrados[0].id : "");
  }
}

//indica si la capa de modales HTML está abierta actualmente
function hayModalAbierto() 
{
  let capa = document.querySelector("#capaModales");
  return (capa != null && capa.classList.contains("abierto"));
}

//muestra un único panel dentro de la capa de modales HTML
function mostrarCapaModales(idPanel_) 
{
  let capa = document.querySelector("#capaModales");
  if (capa == null) 
  {
    return;
  }

  let ids = ["#panelPerfil", "#panelFormPerfil", "#modalConfirmarEliminar", "#modalFinPartida"];
  for (let i = 0; i < ids.length; i = i + 1) 
  {
    let panel = document.querySelector(ids[i]);
    if (panel != null) 
    {
      if (ids[i] == idPanel_) 
      {
        panel.classList.remove("oculto");
      } 
      else 
      {
        panel.classList.add("oculto");
      }
    }
  }

  capa.classList.add("abierto");
  cursor();
}

//cierra todos los modales HTML y restaura el puntero del juego
function cerrarModales() 
{
  let capa = document.querySelector("#capaModales");
  if (capa != null) 
  {
    capa.classList.remove("abierto");
  }
  let ids = ["#panelPerfil", "#panelFormPerfil", "#modalConfirmarEliminar", "#modalFinPartida"];
  for (let i = 0; i < ids.length; i = i + 1) 
  {
    let panel = document.querySelector(ids[i]);
    if (panel != null) 
    {
      panel.classList.add("oculto");
    }
  }
  frameCierreModal = frameCount;
  noCursor();
}

//abre la pantalla de lista de perfiles
function abrirPantallaPerfil() 
{
  renderizarListaPerfiles();
  mostrarCapaModales("#panelPerfil");
}

//construye los elementos de la lista de perfiles guardados
function renderizarListaPerfiles() 
{
  let contenedor = document.querySelector("#listaPerfiles");
  let textoVacio = document.querySelector("#vacioPerfiles");
  if (contenedor == null || textoVacio == null) 
  {
    return;
  }

  contenedor.innerHTML = "";
  let perfiles = obtenerPerfiles();

  if (perfiles.length == 0) 
  {
    textoVacio.classList.remove("oculto");
    return;
  }
  textoVacio.classList.add("oculto");

  let urlMoneda = obtenerUrlIconoMoneda();

  for (let i = 0; i < perfiles.length; i = i + 1) 
  {
    let p = perfiles[i];
    let edad = calcularEdad(p.fechaNacimiento);
    let textoEdad = (edad != null) ? (edad + " años") : "—";

    let item = document.createElement("div");
    item.className = "itemPerfil";

    let info = document.createElement("div");
    info.className = "infoPerfil";

    let lineaNombre = document.createElement("div");
    lineaNombre.className = "lineaNombrePerfil";
    lineaNombre.textContent = p.nombre + " · " + textoEdad;
    info.appendChild(lineaNombre);

    let lineaNacimiento = document.createElement("div");
    lineaNacimiento.className = "lineaFechaPerfil";
    lineaNacimiento.textContent = "Nacimiento: " + p.fechaNacimiento;
    info.appendChild(lineaNacimiento);

    if (p.record != null && p.record > 0) 
    {
      let puesto = obtenerPuestoEnTop3(p.id);
      let astros = (puesto != -1) ? RECOMPENSAS_PUESTO[puesto] : 0;

      let lineaRecord = document.createElement("div");
      lineaRecord.className = "lineaRecordPerfil";

      let textoRecord = document.createElement("span");
      textoRecord.textContent = "Mejor puntaje: " + p.record + " · " + astros + " ASTRO$";
      lineaRecord.appendChild(textoRecord);

      if (urlMoneda != "") 
      {
        let iconoMoneda = document.createElement("img");
        iconoMoneda.className = "iconoMonedaPerfil";
        iconoMoneda.src = urlMoneda;
        iconoMoneda.alt = "";
        lineaRecord.appendChild(iconoMoneda);
      }

      let lineaFecha = document.createElement("div");
      lineaFecha.className = "lineaFechaPerfil";
      lineaFecha.textContent = p.recordFecha + " " + p.recordHora;

      info.appendChild(lineaRecord);
      info.appendChild(lineaFecha);
    } 
    else 
    {
      let lineaSinPartidas = document.createElement("div");
      lineaSinPartidas.className = "lineaFechaPerfil";
      lineaSinPartidas.textContent = "Sin partidas todavía";
      info.appendChild(lineaSinPartidas);
    }

    let acciones = document.createElement("div");
    acciones.className = "accionesPerfil";

    let btnEditar = document.createElement("button");
    btnEditar.type = "button";
    btnEditar.className = "btnJuego btnChico";
    btnEditar.textContent = "EDITAR";
    btnEditar.addEventListener("click", function() 
    {
      haptic("ui");
      abrirFormularioPerfil(p.id);
    });

    let btnEliminar = document.createElement("button");
    btnEliminar.type = "button";
    btnEliminar.className = "btnJuego btnChico";
    btnEliminar.textContent = "ELIMINAR";
    btnEliminar.addEventListener("click", function() 
    {
      haptic("ui");
      abrirModalConfirmarEliminar(p.id);
    });

    acciones.appendChild(btnEditar);
    acciones.appendChild(btnEliminar);
    item.appendChild(info);
    item.appendChild(acciones);
    contenedor.appendChild(item);
  }
}

//abre el formulario para crear o editar un perfil
function abrirFormularioPerfil(id_) 
{
  idPerfilEnEdicion = id_ || "";
  let titulo = document.querySelector("#tituloFormPerfil");
  let inputNombre = document.querySelector("#inputNombrePerfil");
  let inputFecha = document.querySelector("#inputFechaPerfil");
  let infoEdad = document.querySelector("#infoEdadPerfil");
  let textoError = document.querySelector("#errorFormPerfil");

  if (idPerfilEnEdicion == "") 
  {
    titulo.textContent = "NUEVO PERFIL";
    inputNombre.value = "";
    inputFecha.value = "";
    infoEdad.classList.add("oculto");
  } 
  else 
  {
    let perfil = obtenerPerfilPorId(idPerfilEnEdicion);
    titulo.textContent = "EDITAR PERFIL";
    inputNombre.value = perfil ? perfil.nombre : "";
    inputFecha.value = perfil ? perfil.fechaNacimiento : "";
    let edad = perfil ? calcularEdad(perfil.fechaNacimiento) : null;
    if (edad != null) 
    {
      infoEdad.textContent = "Edad: " + edad + " años";
      infoEdad.classList.remove("oculto");
    } 
    else 
    {
      infoEdad.classList.add("oculto");
    }
  }

  inputFecha.dataset.largoAnterior = "" + inputFecha.value.length;
  textoError.classList.add("oculto");
  mostrarCapaModales("#panelFormPerfil");
  inputNombre.focus();
}

//valida y guarda el perfil del formulario Nuevo / Editar
function guardarFormularioPerfil() 
{
  let inputNombre = document.querySelector("#inputNombrePerfil");
  let inputFecha = document.querySelector("#inputFechaPerfil");
  let textoError = document.querySelector("#errorFormPerfil");
  let nombre = inputNombre.value.trim();
  let fecha = inputFecha.value.trim();

  if (nombre == "") 
  {
    textoError.textContent = "Ingresá un nombre.";
    textoError.classList.remove("oculto");
    return;
  }

  let errorFecha = validarFecha(fecha);
  if (errorFecha != "") 
  {
    textoError.textContent = errorFecha;
    textoError.classList.remove("oculto");
    return;
  }

  if (idPerfilEnEdicion == "") 
  {
    let creado = crearPerfil(nombre, fecha);
    guardarUltimoPerfilId(creado.id);
  } 
  else 
  {
    editarPerfil(idPerfilEnEdicion, nombre, fecha);
  }

  abrirPantallaPerfil();
}

//abre el modal propio de confirmación para eliminar un perfil
function abrirModalConfirmarEliminar(id_) 
{
  idPerfilAEliminar = id_;
  let perfil = obtenerPerfilPorId(id_);
  let texto = document.querySelector("#textoConfirmarEliminar");
  texto.textContent = "¿Eliminar el perfil \"" + (perfil ? perfil.nombre : "") + "\"?";
  mostrarCapaModales("#modalConfirmarEliminar");
}

//confirma la eliminación del perfil seleccionado
function confirmarEliminarPerfil() 
{
  if (idPerfilAEliminar != "") 
  {
    eliminarPerfilPorId(idPerfilAEliminar);
    idPerfilAEliminar = "";
  }
  abrirPantallaPerfil();
}

//abre el modal de fin de partida tras concluir los efectos visuales
function abrirModalFinPartida() 
{
  if (!juego) 
  {
    return;
  }
  juego.modalFinAbierto = true;

  let titulo = document.querySelector("#tituloModalFin");
  let textoPuntaje = document.querySelector("#puntajeModalFin");
  let bloquePrincipal = document.querySelector("#bloquePrincipalFin");
  let bloqueConfirmarNoGuardar = document.querySelector("#bloqueConfirmarNoGuardarFin");
  let bloqueSelect = document.querySelector("#bloqueSelectPerfilFin");
  let selectPerfil = document.querySelector("#selectPerfilFin");
  let bloqueCrear = document.querySelector("#bloqueCrearPerfilFin");
  let inputNombre = document.querySelector("#inputNombreFin");
  let inputFecha = document.querySelector("#inputFechaFin");
  let errorCrear = document.querySelector("#errorCrearFin");
  let mensajeRecord = document.querySelector("#mensajeRecordFin");
  let btnAceptar = document.querySelector("#btnAceptarFin");

  titulo.textContent = (juego.resultado == "VICTORIA") ? "PARTIDA COMPLETADA" : "FIN DE LA PARTIDA";
  textoPuntaje.textContent = "Puntaje: " + juego.puntajeFinal;

  bloquePrincipal.classList.remove("oculto");
  bloqueConfirmarNoGuardar.classList.add("oculto");

  let perfiles = obtenerPerfiles();
  if (perfiles.length > 0) 
  {
    cargarSelectPerfilFin(obtenerUltimoPerfilId());
    bloqueSelect.classList.remove("oculto");
    bloqueCrear.classList.add("oculto");
    mensajeRecord.classList.remove("oculto");
    btnAceptar.disabled = false;
    actualizarMensajeRecordFin();
  } 
  else 
  {
    selectPerfil.innerHTML = "";
    bloqueSelect.classList.add("oculto");
    bloqueCrear.classList.remove("oculto");
    mensajeRecord.classList.add("oculto");
    btnAceptar.disabled = true;
    inputNombre.value = "";
    inputFecha.value = "";
    inputFecha.dataset.largoAnterior = "0";
    errorCrear.classList.add("oculto");
  }

  mostrarCapaModales("#modalFinPartida");
  if (perfiles.length == 0) 
  {
    inputNombre.focus();
  } 
  else 
  {
    selectPerfil.focus();
  }
}

//llena el select de perfiles del modal de fin de partida y preselecciona el indicado
function cargarSelectPerfilFin(idPreferido_) 
{
  let selectPerfil = document.querySelector("#selectPerfilFin");
  let perfiles = obtenerPerfiles();
  if (selectPerfil == null) 
  {
    return;
  }

  selectPerfil.innerHTML = "";
  for (let i = 0; i < perfiles.length; i = i + 1) 
  {
    let p = perfiles[i];
    let edad = calcularEdad(p.fechaNacimiento);
    let opcion = document.createElement("option");
    opcion.value = p.id;
    opcion.textContent = p.nombre + (edad != null ? " (" + edad + " años)" : "");
    selectPerfil.appendChild(opcion);
  }

  if (perfiles.length > 0) 
  {
    if (idPreferido_ && obtenerPerfilPorId(idPreferido_) != null) 
    {
      selectPerfil.value = idPreferido_;
    } 
    else 
    {
      selectPerfil.value = perfiles[0].id;
    }
  }
}

//crea el primer perfil desde el formulario interno del modal de fin de partida
function crearPerfilDesdeModalFin() 
{
  let inputNombre = document.querySelector("#inputNombreFin");
  let inputFecha = document.querySelector("#inputFechaFin");
  let errorCrear = document.querySelector("#errorCrearFin");
  let bloqueSelect = document.querySelector("#bloqueSelectPerfilFin");
  let bloqueCrear = document.querySelector("#bloqueCrearPerfilFin");
  let mensajeRecord = document.querySelector("#mensajeRecordFin");
  let btnAceptar = document.querySelector("#btnAceptarFin");
  let selectPerfil = document.querySelector("#selectPerfilFin");

  let nombre = inputNombre.value.trim();
  let fecha = inputFecha.value.trim();

  if (nombre == "") 
  {
    errorCrear.textContent = "Ingresá un nombre.";
    errorCrear.classList.remove("oculto");
    return;
  }

  let errorFecha = validarFecha(fecha);
  if (errorFecha != "") 
  {
    errorCrear.textContent = errorFecha;
    errorCrear.classList.remove("oculto");
    return;
  }

  let nuevoPerfil = crearPerfil(nombre, fecha);
  guardarUltimoPerfilId(nuevoPerfil.id);

  cargarSelectPerfilFin(nuevoPerfil.id);
  bloqueCrear.classList.add("oculto");
  bloqueSelect.classList.remove("oculto");
  mensajeRecord.classList.remove("oculto");
  btnAceptar.disabled = false;
  actualizarMensajeRecordFin();
  selectPerfil.focus();
}

//actualiza el mensaje de récord personal al cambiar el perfil en el modal de fin de partida
function actualizarMensajeRecordFin() 
{
  if (!juego) 
  {
    return;
  }
  let selectPerfil = document.querySelector("#selectPerfilFin");
  let mensajeRecord = document.querySelector("#mensajeRecordFin");
  let btnAceptar = document.querySelector("#btnAceptarFin");
  let perfil = obtenerPerfilPorId(selectPerfil.value);

  if (perfil == null) 
  {
    btnAceptar.disabled = true;
    mensajeRecord.classList.add("oculto");
    return;
  }

  btnAceptar.disabled = false;
  mensajeRecord.classList.remove("oculto");
  let recordPrevio = (perfil.record != null) ? perfil.record : 0;

  if (juego.resultado == "VICTORIA" && juego.puntajeFinal > recordPrevio) 
  {
    mensajeRecord.textContent = "¡Nuevo récord personal!";
  } 
  else 
  {
    mensajeRecord.textContent = "No superaste tu récord (" + recordPrevio + ")";
  }
}

//confirma el perfil elegido al terminar la partida y registra puntaje/récord
function confirmarModalFinPartida() 
{
  if (!juego || juego.perfilConfirmado == true) 
  {
    return;
  }

  let perfiles = obtenerPerfiles();
  let selectPerfil = document.querySelector("#selectPerfilFin");
  if (perfiles.length == 0 || selectPerfil == null) 
  {
    return;
  }

  let perfilElegido = obtenerPerfilPorId(selectPerfil.value);
  if (perfilElegido == null) 
  {
    return;
  }

  guardarUltimoPerfilId(perfilElegido.id);

  let superoRecord = false;
  if (juego.resultado == "VICTORIA") 
  {
    let ahora = new Date();
    let fechaHoy = formatearFechaActual(ahora);
    let hora24 = formatearHora24(ahora);
    let recordPrevio = (perfilElegido.record != null) ? perfilElegido.record : 0;

    //solo un promedio estrictamente mayor reemplaza al registro vigente (no empates)
    if (juego.puntajeFinal > recordPrevio) 
    {
      superoRecord = true;
      let lista = obtenerPerfiles();
      for (let i = 0; i < lista.length; i = i + 1) 
      {
        if (lista[i].id == perfilElegido.id) 
        {
          lista[i].record = juego.puntajeFinal;
          lista[i].recordFecha = fechaHoy;
          lista[i].recordHora = hora24;
          lista[i].recordTimestamp = ahora.getTime();
          lista[i].recordDatos = 
          {
            segundos: juego.segundosFinales,
            resultado: juego.resultado,
            nivelO2W: juego.nivelO2W,
            porcentajePlataforma: juego.porcentajeIntactaFinal,
            cantidadDesviados: juego.cantidadDesviados
          };
          perfilElegido = lista[i];
        }
      }
      guardarPerfiles(lista);
    }
  }

  let puesto = obtenerPuestoEnTop3(perfilElegido.id);
  juego.puestoObtenido = (juego.resultado == "VICTORIA" && superoRecord == true) ? puesto : -1;
  if (puesto != -1) 
  {
    idPerfilDestacadoPuntajes = perfilElegido.id;
    mostrarAvisoFueraTop3 = false;
  } 
  else 
  {
    idPerfilDestacadoPuntajes = "";
    mejorPuntajeDestacado = (perfilElegido.record != null) ? perfilElegido.record : 0;
    mostrarAvisoFueraTop3 = true;
  }

  juego.perfilConfirmado = true;
  juego.modalFinAbierto = false;
  cerrarModales();
}

//cierra el modal de fin de partida sin registrar puntaje ni récord
function confirmarNoGuardarFin() 
{
  if (!juego || juego.perfilConfirmado == true) 
  {
    return;
  }

  juego.puestoObtenido = -1;
  juego.perfilConfirmado = true;
  juego.modalFinAbierto = false;
  cerrarModales();
}

//enlaza los eventos de los botones, inputs, select y tecla Enter en los modales HTML
function inicializarModales() 
{
  let capaModales = document.querySelector("#capaModales");
  let btnNuevoPerfil = document.querySelector("#btnNuevoPerfil");
  let btnAtrasPerfil = document.querySelector("#btnAtrasPerfil");
  let btnGuardarPerfil = document.querySelector("#btnGuardarPerfil");
  let btnCancelarFormPerfil = document.querySelector("#btnCancelarFormPerfil");
  let btnConfirmarEliminar = document.querySelector("#btnConfirmarEliminar");
  let btnCancelarEliminar = document.querySelector("#btnCancelarEliminar");
  let btnAceptarFin = document.querySelector("#btnAceptarFin");
  let btnCrearPerfilFin = document.querySelector("#btnCrearPerfilFin");
  let btnNoGuardarFin = document.querySelector("#btnNoGuardarFin");
  let btnConfirmarNoGuardarFin = document.querySelector("#btnConfirmarNoGuardarFin");
  let btnVolverNoGuardarFin = document.querySelector("#btnVolverNoGuardarFin");
  let selectPerfilFin = document.querySelector("#selectPerfilFin");
  let inputFechaPerfil = document.querySelector("#inputFechaPerfil");
  let inputFechaFin = document.querySelector("#inputFechaFin");
  let infoEdadPerfil = document.querySelector("#infoEdadPerfil");

  if (capaModales) 
  {
    capaModales.addEventListener("click", function(evento_) 
    {
      if (evento_.target == capaModales) 
      {
        evento_.stopPropagation();
      }
    });
  }

  if (btnNuevoPerfil) 
  {
    btnNuevoPerfil.addEventListener("click", function() 
    {
      haptic("ui");
      abrirFormularioPerfil("");
    });
  }

  if (btnAtrasPerfil) 
  {
    btnAtrasPerfil.addEventListener("click", function() 
    {
      haptic("ui");
      cerrarModales();
      estado = ESTADO_MENU;
    });
  }

  if (btnGuardarPerfil) 
  {
    btnGuardarPerfil.addEventListener("click", function() 
    {
      haptic("ui");
      guardarFormularioPerfil();
    });
  }

  if (btnCancelarFormPerfil) 
  {
    btnCancelarFormPerfil.addEventListener("click", function() 
    {
      haptic("ui");
      abrirPantallaPerfil();
    });
  }

  if (btnConfirmarEliminar) 
  {
    btnConfirmarEliminar.addEventListener("click", function() 
    {
      haptic("ui");
      confirmarEliminarPerfil();
    });
  }

  if (btnCancelarEliminar) 
  {
    btnCancelarEliminar.addEventListener("click", function() 
    {
      haptic("ui");
      idPerfilAEliminar = "";
      abrirPantallaPerfil();
    });
  }

  if (btnCrearPerfilFin) 
  {
    btnCrearPerfilFin.addEventListener("click", function() 
    {
      haptic("ui");
      crearPerfilDesdeModalFin();
    });
  }

  if (btnAceptarFin) 
  {
    btnAceptarFin.addEventListener("click", function() 
    {
      if (btnAceptarFin.disabled == true) 
      {
        return;
      }
      haptic("ui");
      confirmarModalFinPartida();
    });
  }

  if (btnNoGuardarFin) 
  {
    btnNoGuardarFin.addEventListener("click", function() 
    {
      haptic("ui");
      document.querySelector("#bloquePrincipalFin").classList.add("oculto");
      document.querySelector("#bloqueConfirmarNoGuardarFin").classList.remove("oculto");
    });
  }

  if (btnVolverNoGuardarFin) 
  {
    btnVolverNoGuardarFin.addEventListener("click", function() 
    {
      haptic("ui");
      document.querySelector("#bloqueConfirmarNoGuardarFin").classList.add("oculto");
      document.querySelector("#bloquePrincipalFin").classList.remove("oculto");
    });
  }

  if (btnConfirmarNoGuardarFin) 
  {
    btnConfirmarNoGuardarFin.addEventListener("click", function() 
    {
      haptic("ui");
      confirmarNoGuardarFin();
    });
  }

  if (selectPerfilFin) 
  {
    selectPerfilFin.addEventListener("change", function() 
    {
      actualizarMensajeRecordFin();
    });
  }

  if (inputFechaPerfil) 
  {
    inputFechaPerfil.addEventListener("input", function() 
    {
      let largoAnterior = parseInt(inputFechaPerfil.dataset.largoAnterior || "0", 10);
      let esBorrado = (inputFechaPerfil.value.length < largoAnterior);
      autoCompletarFechaNacimiento(inputFechaPerfil, esBorrado);
      inputFechaPerfil.dataset.largoAnterior = "" + inputFechaPerfil.value.length;

      let edad = calcularEdad(inputFechaPerfil.value);
      if (edad != null) 
      {
        infoEdadPerfil.textContent = "Edad: " + edad + " años";
        infoEdadPerfil.classList.remove("oculto");
      } 
      else 
      {
        infoEdadPerfil.classList.add("oculto");
      }
    });
  }

  if (inputFechaFin) 
  {
    inputFechaFin.addEventListener("input", function() 
    {
      let largoAnterior = parseInt(inputFechaFin.dataset.largoAnterior || "0", 10);
      let esBorrado = (inputFechaFin.value.length < largoAnterior);
      autoCompletarFechaNacimiento(inputFechaFin, esBorrado);
      inputFechaFin.dataset.largoAnterior = "" + inputFechaFin.value.length;
    });
  }

  document.addEventListener("keydown", function(evento_) 
  {
    if (hayModalAbierto() == false) 
    {
      return;
    }

    let modalFin = document.querySelector("#modalFinPartida");
    let formPerfil = document.querySelector("#panelFormPerfil");
    let modalEliminar = document.querySelector("#modalConfirmarEliminar");

    if (evento_.key == "Enter") 
    {
      if (evento_.target && evento_.target.tagName == "BUTTON") 
      {
        return;
      }
      if (modalFin != null && modalFin.classList.contains("oculto") == false) 
      {
        let bloqueConfirmar = document.querySelector("#bloqueConfirmarNoGuardarFin");
        let bloqueCrear = document.querySelector("#bloqueCrearPerfilFin");
        if (bloqueConfirmar != null && bloqueConfirmar.classList.contains("oculto") == false) 
        {
          return;
        }
        evento_.preventDefault();
        if (bloqueCrear != null && bloqueCrear.classList.contains("oculto") == false) 
        {
          crearPerfilDesdeModalFin();
        } 
        else 
        {
          confirmarModalFinPartida();
        }
      } 
      else if (formPerfil != null && formPerfil.classList.contains("oculto") == false) 
      {
        evento_.preventDefault();
        guardarFormularioPerfil();
      } 
      else if (modalEliminar != null && modalEliminar.classList.contains("oculto") == false) 
      {
        evento_.preventDefault();
        confirmarEliminarPerfil();
      }
    } 
    else if (evento_.key == "Escape") 
    {
      //el modal de fin de partida nunca se cierra con Esc
      if (modalFin != null && modalFin.classList.contains("oculto") == false) 
      {
        return;
      }
      if (formPerfil != null && formPerfil.classList.contains("oculto") == false) 
      {
        evento_.preventDefault();
        abrirPantallaPerfil();
      } 
      else if (modalEliminar != null && modalEliminar.classList.contains("oculto") == false) 
      {
        evento_.preventDefault();
        idPerfilAEliminar = "";
        abrirPantallaPerfil();
      }
    }
  });
}

//Móvil: detección, modal, pads y mira. No altera el disparo de escritorio.

function esTelefonoVertical() 
{
  return window.matchMedia("(pointer: coarse) and (orientation: portrait) and (max-width: 500px)").matches;
}

function esTelefonoHorizontal() 
{
  return window.matchMedia("(pointer: coarse) and (orientation: landscape) and (max-height: 500px)").matches;
}

function esTelefono() 
{
  if (esTelefonoVertical() == true || esTelefonoHorizontal() == true) 
  {
    return true;
  }
  return false;
}

function aplicarPixelDensityMovil() 
{
  if (esTelefono() == true) 
  {
    pixelDensity(1);
  }
}

function factorEscalaCanvas() 
{
  if (lienzo == undefined || lienzo.elt == undefined) 
  {
    return 1;
  }
  let anchoMostrado = lienzo.elt.clientWidth;
  if (anchoMostrado <= 0) 
  {
    return 1;
  }
  return width / anchoMostrado;
}

function actualizarOrientacionMovil() 
{
  aplicarPixelDensityMovil();
  idPunteroMira = -1;
  miraPresionada = false;
  miraArrastrada = false;
  if (esTelefonoHorizontal() == true)
  {
    aimX = constrain(aimX, 0, width);
    aimY = constrain(aimY, 0, height);
  }
}

function limpiarPasoPadMovimientoMovil() 
{
  if (padPasoUsado == false) 
  {
    return;
  }
  teclaArribaPresionada = false;
  teclaAbajoPresionada = false;
  teclaIzquierdaPresionada = false;
  teclaDerechaPresionada = false;
  padPasoUsado = false;
}

function radioAciertoMovil() 
{
  return MIRA_RADIO_PANTALLA * factorEscalaCanvas();
}

function intentarDesvioMovil(desdeX_, desdeY_, unoSolo_) 
{
  if (juego == undefined || estado != ESTADO_JUEGO || juego.resultado != "") 
  {
    return;
  }

  let radio = radioAciertoMovil();
  for (let i = 0; i < juego.meteoritos.length; i = i + 1) 
  {
    let m = juego.meteoritos[i];
    let cercaX = aimX;
    let cercaY = aimY;
    if (desdeX_ != undefined && desdeY_ != undefined)
    {
      let dx = aimX - desdeX_;
      let dy = aimY - desdeY_;
      let largo = dx * dx + dy * dy;
      if (largo > 0)
      {
        let tramo = constrain(((m.x - desdeX_) * dx + (m.y - desdeY_) * dy) / largo, 0, 1);
        cercaX = desdeX_ + dx * tramo;
        cercaY = desdeY_ + dy * tramo;
      }
    }
    if (m.activo == true && m.desviado == false && dist(m.x, m.y, cercaX, cercaY) < radio) 
    {
      m.interceptar();
      juego.cantidadDesviados = juego.cantidadDesviados + 1;
      disparoX = m.x;
      disparoY = m.y;
      frameDisparo = frameCount;
      if (unoSolo_ == true)
      {
        break;
      }
    }
  }
}

function actualizarDisparoMovil() 
{
  if (miraPresionada == true && (miraArrastrada == true ||
  millis() - millisInicioMira >= MIRA_ESPERA_RAFAGA_MS)) 
  {
    intentarDesvioMovil();
  }
}

function actualizarMiraDesdeEvento(evento_) 
{
  let caja = lienzo.elt.getBoundingClientRect();
  if (caja.width <= 0 || caja.height <= 0)
  {
    return;
  }
  aimX = constrain((evento_.clientX - caja.left) * width / caja.width, 0, width);
  aimY = constrain((evento_.clientY - caja.top) * height / caja.height, 0, height);
  miraX = aimX;
  miraY = aimY;
  mouseX = aimX;
  mouseY = aimY;
}

function inicializarMiraMovil() 
{
  if (lienzo == undefined || lienzo.elt == undefined)
  {
    return;
  }
  lienzo.elt.addEventListener("pointerdown", function(evento_)
  {
    if (esTelefonoHorizontal() == false || idPunteroMira != -1 ||
    document.querySelector("#modalInfo").classList.contains("abierto") || hayModalAbierto() == true)
    {
      return;
    }
    evento_.preventDefault();
    idPunteroMira = evento_.pointerId;
    lienzo.elt.setPointerCapture(evento_.pointerId);
    actualizarMiraDesdeEvento(evento_);
    mousePressed(evento_);
    miraPresionada = true;
    miraArrastrada = false;
    millisInicioMira = millis();
    intentarDesvioMovil(undefined, undefined, true);
  });
  lienzo.elt.addEventListener("pointermove", function(evento_)
  {
    if (evento_.pointerId != idPunteroMira || esTelefonoHorizontal() == false)
    {
      return;
    }
    evento_.preventDefault();
    let desdeX = aimX;
    let desdeY = aimY;
    actualizarMiraDesdeEvento(evento_);
    if (aimX != desdeX || aimY != desdeY)
    {
      miraArrastrada = true;
      intentarDesvioMovil(desdeX, desdeY);
    }
  });
  lienzo.elt.addEventListener("pointerup", soltarMira);
  lienzo.elt.addEventListener("pointercancel", soltarMira);
  lienzo.elt.addEventListener("lostpointercapture", soltarMira);

  function soltarMira(evento_)
  {
    if (evento_.pointerId != idPunteroMira)
    {
      return;
    }
    idPunteroMira = -1;
    miraPresionada = false;
    miraArrastrada = false;
  }
}

function direccionPadDesdeEvento(pad_, evento_, permitirDiagonal_) 
{
  let caja = pad_.getBoundingClientRect();
  let dx = evento_.clientX - (caja.left + caja.width / 2);
  let dy = evento_.clientY - (caja.top + caja.height / 2);
  let zona = Math.min(caja.width, caja.height) * 0.1;
  let arriba = false;
  let abajo = false;
  let izquierda = false;
  let derecha = false;

  if (Math.sqrt(dx * dx + dy * dy) > zona)
  {
    let angulo = Math.atan2(dy, dx);
    if (permitirDiagonal_ == true)
    {
      let sector = (Math.round(angulo / (Math.PI / 4)) + 8) % 8;
      arriba = (sector == 5 || sector == 6 || sector == 7);
      abajo = (sector == 1 || sector == 2 || sector == 3);
      izquierda = (sector == 3 || sector == 4 || sector == 5);
      derecha = (sector == 7 || sector == 0 || sector == 1);
    }
    else
    {
      let sector = (Math.round(angulo / (Math.PI / 2)) + 4) % 4;
      arriba = (sector == 3);
      abajo = (sector == 1);
      izquierda = (sector == 2);
      derecha = (sector == 0);
    }
  }

  return [arriba, abajo, izquierda, derecha];
}

function aplicarPasoMovimientoPad(dirs_) 
{
  teclaArribaPresionada = false;
  teclaAbajoPresionada = false;
  teclaIzquierdaPresionada = false;
  teclaDerechaPresionada = false;
  if (dirs_[0] == true) 
  {
    teclaArribaPresionada = true;
  }
  if (dirs_[1] == true) 
  {
    teclaAbajoPresionada = true;
  }
  if (dirs_[2] == true) 
  {
    teclaIzquierdaPresionada = true;
  }
  if (dirs_[3] == true) 
  {
    teclaDerechaPresionada = true;
  }
  padPasoUsado = true;
  if (juego != undefined && estado == ESTADO_JUEGO && juego.resultado == "")
  {
    juego.astronauta.moverse(juego);
  }
  limpiarPasoPadMovimientoMovil();
}

function inicializarPad(pad_) 
{
  if (pad_ == null) 
  {
    return;
  }
  let idPuntero = -1;
  pad_.addEventListener("contextmenu", function(evento_) 
  {
    evento_.preventDefault();
  });
  pad_.addEventListener("pointerdown", function(evento_) 
  {
    evento_.preventDefault();
    evento_.stopPropagation();
    if (esTelefonoHorizontal() == false || idPuntero != -1 ||
    document.querySelector("#modalInfo").classList.contains("abierto") || hayModalAbierto() == true)
    {
      return;
    }
    if (typeof getAudioContext == "function" && getAudioContext().state != "running") 
    {
      getAudioContext().resume();
    }
    idPuntero = evento_.pointerId;
    pad_.setPointerCapture(evento_.pointerId);
    aplicarPasoMovimientoPad(direccionPadDesdeEvento(pad_, evento_, false));
  });
  pad_.addEventListener("pointerup", soltarPad);
  pad_.addEventListener("pointercancel", soltarPad);
  pad_.addEventListener("lostpointercapture", soltarPad);

  function soltarPad(evento_) 
  {
    if (evento_.pointerId != idPuntero)
    {
      return;
    }
    idPuntero = -1;
  }
}

function inicializarMovil() 
{
  let btnInfo = document.querySelector("#btnInfo");
  let modalInfo = document.querySelector("#modalInfo");
  let btnCerrarInfo = document.querySelector("#btnCerrarInfo");
  if (btnInfo != null && modalInfo != null) 
  {
    btnInfo.addEventListener("click", function() 
    {
      actualizarOrientacionMovil();
      modalInfo.classList.add("abierto");
    });
  }
  if (btnCerrarInfo != null && modalInfo != null) 
  {
    btnCerrarInfo.addEventListener("click", function() 
    {
      modalInfo.classList.remove("abierto");
    });
  }

  inicializarPad(document.querySelector("#padMovimiento"));
  inicializarPad(document.querySelector("#padMovimientoDerecho"));
  inicializarMiraMovil();

  if (lienzo != undefined && lienzo.elt != undefined) 
  {
    lienzo.elt.addEventListener("contextmenu", function(evento_) 
    {
      evento_.preventDefault();
    });
  }

  let uiMovil = document.querySelector("#uiMovil");
  if (uiMovil != null) 
  {
    uiMovil.addEventListener("contextmenu", function(evento_) 
    {
      evento_.preventDefault();
    });
  }

  if (window.matchMedia) 
  {
    let consultaHorizontal = window.matchMedia("(orientation: landscape)");
    if (consultaHorizontal.addEventListener) 
    {
      consultaHorizontal.addEventListener("change", actualizarOrientacionMovil);
    }
  }

  window.addEventListener("orientationchange", actualizarOrientacionMovil);
  actualizarOrientacionMovil();
}

function inicializarHaptica() 
{
  try 
  {
    vibracionActiva = localStorage.getItem(CLAVE_VIBRACION) != "0";
  } 
  catch (error) {}
}

function guardarPreferenciaVibracion() 
{
  try 
  {
    localStorage.setItem(CLAVE_VIBRACION, vibracionActiva ? "1" : "0");
  } 
  catch (error) {}
}

function duracionPatronHaptica(patron_) 
{
  return patron_.reduce(function(a_, b_) 
  {
    return a_ + b_;
  }, 0);
}

//pulso háptico según el tipo: no hace nada en escritorio o con la vibración desactivada, y
//cancela el pulso en curso si el nuevo tiene mayor prioridad
function haptic(tipo_) 
{
  if (vibracionActiva == false || esTelefono() == false) 
  {
    return;
  }

  let configuracion = CONFIG_HAPTICA[tipo_];
  let ahora = millis();
  let ultimaVez = hapticaUltimaMs[tipo_];
  if (ultimaVez != undefined && ahora - ultimaVez < configuracion.esperaMinMs) 
  {
    return;
  }

  let hayPulsoActivo = ahora < hapticaFinMs;
  if (hayPulsoActivo == true && CONFIG_HAPTICA[hapticaTipoActivo].prioridad > configuracion.prioridad) 
  {
    return;
  }

  hapticaUltimaMs[tipo_] = ahora;
  hapticaTipoActivo = tipo_;
  hapticaFinMs = ahora + duracionPatronHaptica(configuracion.patron);

  try 
  {
    if (typeof navigator.vibrate == "function") 
    {
      if (hayPulsoActivo == true) 
      {
        navigator.vibrate(0);
      }
      navigator.vibrate(configuracion.patron);
    }
  } 
  catch (error) {}
}