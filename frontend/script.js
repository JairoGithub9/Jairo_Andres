//Obtener referencias al DOM
const btnEnviar      = document.getElementById("enviar");
const campoNombre    = document.getElementById("nombre");
const campoCorreo    = document.getElementById("correo");
const campoClave     = document.getElementById("password");
const preRespuesta   = document.getElementById("respuestaJson");
const menu           = document.getElementById("menu");
const seccionPokemon = document.getElementById("seccionPokemon");
const btnBuscar      = document.getElementById("botonBuscar");
const campoPokemon   = document.getElementById("entradaNombre");
const resultado      = document.getElementById("resultado");

// inicialización
function inicializar() {
  btnEnviar.addEventListener("click", registroHandler);
  btnBuscar.addEventListener("click", busquedaHandler);
}
inicializar();




//Leer datos del formulario de registro
function leerFormulario() {

  const captchaToken = grecaptcha.getResponse();

if (!captchaToken) {
    alert("Por favor completa el reCAPTCHA.");
    return null;
  }

  return {
    nombre: campoNombre.value.trim(),
    correo: campoCorreo.value.trim(),
    password: campoClave.value.trim(),
    captcha: captchaToken 
  };
}

//  Validar datos del formulario
function validarFormulario(datos) {
  if (!datos.nombre || !datos.correo || !datos.password) {
    alert("Completa todos los campos.");
    return false;
  }
  // Validación sencilla de correo
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!re.test(datos.correo)) {
    alert("Introduce un correo válido.");
    return false;
  }
  return true;
}

//Mostrar payload en pantalla para depurar
function mostrarPreview(datos) {
  preRespuesta.textContent = JSON.stringify(datos, null, 2);
}

//Enviar datos al backend
async function enviarAlBackend(datos) {
  const resp = await fetch("http://localhost:8000/registro", {
    method:  "POST",
    headers: { "Content-Type": "application/json" },
    body:    JSON.stringify(datos)
  });
  return resp;
}

//  Manejar la respuesta del backend
async function manejarRespuesta(resp) {
  const data = await resp.json();
  if (!resp.ok) {
    // Extraer errores de Pydantic
    const detalle = Array.isArray(data.detail)
      ? data.detail.map(e => e.msg).join("\n")
      : data.detail;
    alert(" Error:\n" + detalle);
    return false;
  }
  alert("OK " + data.mensaje);
  mostrarPreview(data);
  return true;
}

//  Cambiar de sección tras el registro
function mostrarSeccionPokemon() {
  menu.style.display          = "none";
  seccionPokemon.style.display = "block";
}

//   (orquesta todo el registro)
async function registroHandler() {
  const datos = leerFormulario();
  if (!datos) return; 

  if (!validarFormulario(datos)) return;
  mostrarPreview(datos);

  try {
    const resp = await enviarAlBackend(datos);
    const ok   = await manejarRespuesta(resp);
    if (ok) mostrarSeccionPokemon();
  } catch (e) {
    console.error("Error Conexión fallida:", e);
    alert("Error No se pudo conectar al servidor.");
  }
}


// Handler de búsqueda de Pokémon
async function busquedaHandler() {
  const nombre = campoPokemon.value.trim().toLowerCase();
  if (!nombre) {
    return alert(" Escribe el nombre de un Pokémon.");
  }
  try {
    const resp = await fetch(`https://pokeapi.co/api/v2/pokemon/${nombre}`);
    if (!resp.ok) throw new Error("Pokémon no encontrado ");
    const datos = await resp.json();
    mostrarPokemon(datos);
  } catch (e) {
    resultado.innerHTML = `<p style="color:red;">${e.message}</p>`;
    console.error(" Error al buscar Pokémon:", e);
  }
}

//  mostrar datos del Pokémon
function mostrarPokemon(d) {
  resultado.innerHTML = `
    <h2>${d.name.toUpperCase()} (ID: ${d.id})</h2>
    <img src="${d.sprites.front_default}" alt="${d.name}" />
    <p><strong>Altura:</strong> ${(d.height/10).toFixed(1)} m</p>
    <p><strong>Peso:</strong> ${(d.weight/10).toFixed(1)} kg</p>
  `;
}
