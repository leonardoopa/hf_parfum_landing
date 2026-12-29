// Posto em toda página antes dos scripts do site: o link do WhatsApp nunca é seguido.
// O clique ainda chega ao site, que registra o pedido como faria de verdade.
for (const tipo of ["click", "auxclick"]) {
  window.addEventListener(
    tipo,
    (evento) => {
      const link = evento.target instanceof Element && evento.target.closest("a[href]");
      if (link && /\/\/(wa\.me|api\.whatsapp\.com)\//.test(link.href)) evento.preventDefault();
    },
    true,
  );
}
