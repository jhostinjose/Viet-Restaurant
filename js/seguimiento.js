document.addEventListener('DOMContentLoaded', () => {
    const API_URL = '[https://viet-restaurante.onrender.com](https://viet-restaurante.onrender.com)';
    const idSesionMesa = localStorage.getItem('idSesionMesa') || 1;

    const statusPill = document.getElementById('status-pill');
    const dotRecibido = document.getElementById('dot-recibido');
    const dotPreparacion = document.getElementById('dot-preparacion');
    const dotListo = document.getElementById('dot-listo');
    const descPlatos = document.getElementById('desc-platos');

    let redireccionando = false;

    async function verificarEstadoPedido() {
        try {
            // Consultamos siempre el último pedido activo de la sesión de la mesa
            const response = await fetch(`${API_URL}/api/pedidos/seguimiento-mesa/${idSesionMesa}`);
            if (!response.ok) return;
            const pedido = await response.json();

            if (pedido.resumen_platos && descPlatos) {
                descPlatos.textContent = pedido.resumen_platos;
            }

            // Reiniciar clases de los círculos
            dotRecibido.className = 'timeline-dot';
            dotPreparacion.className = 'timeline-dot';
            dotListo.className = 'timeline-dot';

            const tiempo = pedido.tiempo_estimado_minutos || 12;
            const estadoActual = (pedido.estado || '').toLowerCase().trim();

            if (estadoActual === 'pedido_recibido') {
                statusPill.textContent = `Pedido recibido - ${tiempo} min`;
                dotRecibido.classList.add('dot-completed');
            } 
            else if (estadoActual === 'en_preparacion') {
                statusPill.textContent = `En preparacion - ${tiempo} min`;
                dotRecibido.classList.add('dot-completed');
                dotPreparacion.classList.add('dot-active-prep');
            } 
            else if (estadoActual === 'listo') {
                statusPill.textContent = `¡Listo en tu mesa!`;
                dotRecibido.classList.add('dot-completed');
                dotPreparacion.classList.add('dot-completed');
                dotListo.classList.add('dot-completed');

                // Espera 2.5 segundos y salta automáticamente a buen-provecho.html
                if (!redireccionando) {
                    redireccionando = true;
                    setTimeout(() => {
                        window.location.href = 'buen-provecho.html';
                    }, 2500);
                }
            }
        } catch (error) {
            console.error("Error consultando el seguimiento:", error);
        }
    }

    verificarEstadoPedido();
    setInterval(verificarEstadoPedido, 2500);
});