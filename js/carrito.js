document.addEventListener('DOMContentLoaded', () => {
    
    // Referencias a la UI
    const tableInfo = document.getElementById('cart-table-info');
    const itemsContainer = document.getElementById('cart-items-container');
    const subtotalEl = document.getElementById('cart-subtotal');
    const serviceEl = document.getElementById('cart-service');
    const totalEl = document.getElementById('cart-total');

    // 1. Mostrar la cantidad real de personas
    const totalPersonas = localStorage.getItem('totalPersonas') || 1;
    const formatoPersonas = totalPersonas < 10 ? `0${totalPersonas}` : totalPersonas;
    if(tableInfo) tableInfo.textContent = `Mesa 01 - ${formatoPersonas} personas`;

    // 2. Obtener los productos REALES guardados en memoria
    let carrito = JSON.parse(localStorage.getItem('carritoMesa')) || [];

    // 3. Renderizar y calcular
    function renderizarCarrito() {
        itemsContainer.innerHTML = '';
        let subtotal = 0;

        // Si el carrito está vacío
        if (carrito.length === 0) {
            itemsContainer.innerHTML = '<p style="text-align:center; color:gray; padding: 20px;">El carrito está vacío.</p>';
            subtotalEl.textContent = 'S/ 0.00';
            serviceEl.textContent = 'S/ 0.00';
            totalEl.textContent = 'S/ 0.00';
            return;
        }

        // Si hay productos, los pintamos
        carrito.forEach((item, index) => {
            subtotal += parseFloat(item.precio);
            
            const colorPunto = index % 2 === 0 ? 'dot-gold' : 'dot-green';
            
            // Verificamos la cantidad (por si hay un producto antiguo en caché sin cantidad)
            const cant = item.cantidad ? item.cantidad : 1;
            
            const htmlItem = `
                <div class="cart-item">
                    <div class="cart-item-left">
                        <div class="dot ${colorPunto}"></div>
                        <!-- Etiqueta de cantidad (Ej: 2x) -->
                        <span class="cart-item-qty">${cant}x</span>
                        <span class="cart-item-name">${item.nombre}</span>
                    </div>
                    <div class="cart-item-right">
                        <span class="cart-item-price">S/ ${parseFloat(item.precio).toFixed(2)}</span>
                        <!-- Botón de eliminar con el index del arreglo -->
                        <button class="btn-remove-item" data-index="${index}" aria-label="Eliminar producto">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <path d="M3 6h18"></path>
                                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                                <line x1="10" y1="11" x2="10" y2="17"></line>
                                <line x1="14" y1="11" x2="14" y2="17"></line>
                            </svg>
                        </button>
                    </div>
                </div>
            `;
            itemsContainer.innerHTML += htmlItem;
        });

        // Asignar los eventos de clic a los botones de eliminar
        const botonesEliminar = document.querySelectorAll('.btn-remove-item');
        botonesEliminar.forEach(boton => {
            boton.addEventListener('click', (e) => {
                const index = e.currentTarget.getAttribute('data-index');
                carrito.splice(index, 1);
                localStorage.setItem('carritoMesa', JSON.stringify(carrito));
                renderizarCarrito(); // Repinta el carrito al instante
            });
        });

        // Cálculos matemáticos
        const servicio = subtotal * 0.10; // 10% de servicio
        const total = subtotal + servicio;

        // Actualizar UI
        subtotalEl.textContent = `S/ ${subtotal.toFixed(2)}`;
        serviceEl.textContent = `S/ ${servicio.toFixed(2)}`;
        totalEl.textContent = `S/ ${total.toFixed(2)}`;
    }

    // 4. Confirmación conectada al Backend (en js/carrito.js)
    window.confirmarPedido = async function() {
        if (carrito.length === 0) {
            alert("Por favor, agrega productos a tu carrito antes de confirmar.");
            return;
        }

        const API_URL = '[https://viet-restaurante.onrender.com](https://viet-restaurante.onrender.com)';
        // Obtenemos la sesión de la mesa (o usamos 1 por defecto en tus pruebas)
        const idSesionMesa = parseInt(localStorage.getItem('idSesionMesa')) || 1;

        try {
            // 1. Enviar cada plato del carrito al endpoint POST /api/pedidos/carrito
            for (const item of carrito) {
                const cant = item.cantidad ? item.cantidad : 1;
                const precioUnitario = parseFloat(item.precio) / cant;

                await fetch(`${API_URL}/api/pedidos/carrito`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        ID_sesion_mesa: idSesionMesa,
                        ID_producto: item.id,
                        cantidad: cant,
                        precio_unitario: precioUnitario
                    })
                });
            }

            // 2. Confirmar el pedido y calcular tiempo estimado según cola de cocina
            const respConfirmacion = await fetch(`${API_URL}/api/pedidos/confirmar/${idSesionMesa}`, {
                method: 'POST'
            });
            const datosPedido = await respConfirmacion.json();

            // 3. Guardar el ID del pedido activo para rastrearlo, limpiar carrito e ir a seguimiento
            localStorage.setItem('idPedidoActivo', datosPedido.ID_pedido);
            localStorage.removeItem('carritoMesa');
            window.location.href = 'seguimiento.html';

        } catch (error) {
            console.error("Error al confirmar el pedido:", error);
            alert("No se pudo conectar con el servidor para enviar el pedido.");
        }
    };

    // Inicializar
    renderizarCarrito();
});