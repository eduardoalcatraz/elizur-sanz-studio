
// ELIZUR SANZ STUDIO
// Funciones iniciales de la página

// Mostrar el año actual en el pie de página
const footer = document.querySelector("footer");

if (footer) {
  footer.innerHTML =
    `© ${new Date().getFullYear()} ELIZUR SANZ STUDIO. Todos los derechos reservados.`;
}

// Desplazamiento suave en los enlaces internos
document.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener("click", (event) => {
    const target = document.querySelector(link.getAttribute("href"));

    if (target) {
      event.preventDefault();

      target.scrollIntoView({
        behavior: "smooth"
      });
    }
  });
});
