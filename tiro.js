const video = document.getElementById('videoOculto');
const canvas = document.getElementById('juegoCanvas');
const ctx = canvas.getContext('2d', { willReadFrequently: true });
const marcador = document.getElementById('marcador');
const estado = document.getElementById('estado');

let puntos = 0, juegoActivo = true;
let miraX = 320, miraY = 240; // Posición inicial de la mira

// Configuración del objetivo (un disco que aparece en la pantalla)
let objetivo = { x: 320, y: 200, radio: 30, color: '#ff1744' };

// Canvas oculto en memoria para escanear el LED rojo sin mostrar la cámara
const cProc = document.createElement('canvas');
cProc.width = 640; cProc.height = 480;
const ctxProc = cProc.getContext('2d', { willReadFrequently: true });

function bucleJuego() {
    if (!juegoActivo || video.readyState !== video.HAVE_ENOUGH_DATA) {
        if (juegoActivo) requestAnimationFrame(bucleJuego);
        return;
    }

    // 1. Limpiar pantalla con fondo de juego
    ctx.fillStyle = '#15151c';
    ctx.fillRect(0, 0, 640, 480);

    // 2. Dibujar la cámara espejada SÓLO en el procesador oculto
    ctxProc.save();
    ctxProc.translate(640, 0);
    ctxProc.scale(-1, 1);
    ctxProc.drawImage(video, 0, 0, 640, 480);
    ctxProc.restore();

    // 3. Escanear los píxeles del procesador oculto buscando el LED ROJO
    const fAct = ctxProc.getImageData(0, 0, 640, 480).data;
    
    let sumaX = 0, sumaY = 0, pixelesRojosContados = 0;

    // Escaneamos la pantalla saltando píxeles para máxima velocidad
    for (let y = 0; y < 480; y += 4) {
        for (let x = 0; x < 640; x += 4) {
            const i = (y * 640 + x) * 4;
            const r = fAct[i];
            const g = fAct[i+1];
            const b = fAct[i+2];

            // FILTRO DE LED ROJO: Exige que el Rojo sea extremadamente dominante y brillante
            // Ignora luces cálidas del ambiente buscando un rojo puro saturado
            if (r > 160 && g < 90 && b < 90 && (r - g) > 100) {
                sumaX += x;
                sumaY += y;
                pixelesRojosContados++;
            }
        }
    }

    // Si encontramos píxeles que coincidan con tu LED, calculamos el Centroide (el centro exacto del punto rojo)
    if (pixelesRojosContados > 2) {
        miraX = sumaX / pixelesRojosContados;
        miraY = sumaY / pixelesRojosContados;
        estado.innerText = "¡LED Rojo rastreado con éxito!";
        estado.style.color = "#00ff00";
    } else {
        estado.innerText = "Apunta el LED rojo de tu arma hacia la cámara...";
        estado.style.color = "#ffcc00";
    }

    // 4. Dibujar elementos del juego
    dibujarObjetivo();
    detectarImpacto();
    dibujarMira();

    requestAnimationFrame(bucleJuego);
}

function dibujarObjetivo() {
    ctx.beginPath();
    ctx.arc(objetivo.x, objetivo.y, objetivo.radio, 0, Math.PI * 2);
    ctx.fillStyle = objetivo.color;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#fff';
    ctx.stroke();
    ctx.closePath();

    // Dibujar el centro blanco del blanco de tiro
    ctx.beginPath();
    ctx.arc(objetivo.x, objetivo.y, objetivo.radio / 3, 0, Math.PI * 2);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.closePath();
}

function detectarImpacto() {
    // Calcular distancia entre el centroide de la mira LED y el objetivo
    const dist = Math.sqrt(Math.pow(miraX - objetivo.x, 2) + Math.pow(miraY - objetivo.y, 2));

    // Si la mira se posiciona sobre el objetivo, cuenta como un acierto inmediato
    if (dist < objetivo.radio) {
        puntos += 10;
        marcador.innerText = `Puntos: ${puntos}`;
        
        // Mover el objetivo a otra posición aleatoria de la pantalla
        objetivo.x = Math.random() * 500 + 70;
        objetivo.y = Math.random() * 340 + 70;
    }
}

function dibujarMira() {
    // Dibujar retícula verde estilo militar donde apunta el arma real
    ctx.strokeStyle = '#00ff00';
    ctx.lineWidth = 2;
    
    // Círculo exterior de la mira
    ctx.beginPath();
    ctx.arc(miraX, miraY, 15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.closePath();

    // Punto central
    ctx.beginPath();
    ctx.arc(miraX, miraY, 2, 0, Math.PI * 2);
    ctx.fillStyle = '#00ff00';
    ctx.fill();
    ctx.closePath();
}

if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
    navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } })
        .then((stream) => {
            video.srcObject = stream;
            requestAnimationFrame(bucleJuego); 
        }).catch(() => { 
            estado.innerText = "ERROR: No se pudo acceder a la cámara web."; 
            estado.style.color = "red"; 
        });
} else { 
    requestAnimationFrame(bucleJuego); 
}

