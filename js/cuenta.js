document.addEventListener('DOMContentLoaded', () => {
    const API_URL = '[https://viet-restaurante.onrender.com](https://viet-restaurante.onrender.com)';
    const idSesionMesa = parseInt(localStorage.getItem('idSesionMesa')) || 1;
    const totalPersonas = parseInt(localStorage.getItem('totalPersonas')) || 3;

    const headerInfo = document.getElementById('bill-header-info');
    const shareSubtitle = document.getElementById('share-subtitle');
    const itemsList = document.getElementById('bill-items-list');
    const myTotalEl = document.getElementById('bill-my-total');
    const btnPayAmount = document.getElementById('btn-pay-amount');
    const dinersTabsContainer = document.getElementById('diners-tabs-container');
    const btnEditNames = document.getElementById('btn-edit-names');
    const labelTotalPagar = document.getElementById('label-total-pagar');

    let datosCuenta = null;
    let modoActual = 'iguales'; 
    let metodoPago = 'otro';

    let nombresComensales = JSON.parse(localStorage.getItem('nombresComensales')) || [];
    let comensalActivoIndex = 0; // 0 = "Tú"

    // asignacionesPorPersona[indicePersona][id_detalle] = 1 (entero) | 0.5 (mitad) | 0 (nada)
    let asignacionesPorPersona = {};

    async function cargarCuentaMesa() {
        try {
            const res = await fetch(`${API_URL}/api/pedidos/cuenta/${idSesionMesa}`);
            if (!res.ok) throw new Error('Error al obtener la cuenta');
            datosCuenta = await res.json();

            inicializarAsignaciones();
            actualizarVista();
        } catch (error) {
            console.error("Error cargando la cuenta:", error);
        }
    }

    // Inicializa todos los platos en 0 para que cada comensal seleccione los suyos sin solaparse
    function inicializarAsignaciones() {
        if (!datosCuenta) return;
        for (let i = 0; i < totalPersonas; i++) {
            if (!asignacionesPorPersona[i]) {
                asignacionesPorPersona[i] = {};
                datosCuenta.items.forEach(item => {
                    asignacionesPorPersona[i][item.id_detalle] = 0;
                });
            }
        }
    }

    // Calcula qué fracción de un plato (0, 0.5 o 1) ya fue tomada por OTROS comensales
    function obtenerFraccionOcupadaPorOtros(idDetalle, indicePersonaActual) {
        let ocupado = 0;
        for (let i = 0; i < totalPersonas; i++) {
            if (i !== indicePersonaActual && asignacionesPorPersona[i]) {
                ocupado += (asignacionesPorPersona[i][idDetalle] || 0);
            }
        }
        return ocupado;
    }

    // Devuelve los nombres de quiénes ya separaron ese plato
    function obtenerNombresQueOcupan(idDetalle, indicePersonaActual) {
        let nombres = [];
        for (let i = 0; i < totalPersonas; i++) {
            if (i !== indicePersonaActual && asignacionesPorPersona[i] && asignacionesPorPersona[i][idDetalle] > 0) {
                const frac = asignacionesPorPersona[i][idDetalle];
                const nombre = nombresComensales[i] || (i === 0 ? 'Tú' : `Persona ${i + 1}`);
                nombres.push(frac === 0.5 ? `${nombre} (1/2)` : nombre);
            }
        }
        return nombres.join(', ');
    }

    // --- LÓGICA DEL MODAL DE NOMBRES ---
    window.abrirModalNombres = function() {
        const modal = document.getElementById('modal-nombres');
        const container = document.getElementById('names-inputs-container');
        const desc = document.getElementById('names-modal-desc');

        desc.textContent = `Ingresa los nombres de las ${totalPersonas} personas de la mesa`;
        container.innerHTML = '';

        const ejemplos = ['Tú', 'Maria', 'Carlos', 'Lucia', 'Diego', 'Sofia'];

        for (let i = 0; i < totalPersonas; i++) {
            const valorPrevio = nombresComensales[i] || (i === 0 ? 'Tú' : '');
            const placeholder = i === 0 ? 'Tú (Usuario principal)' : `Nombre persona ${i + 1} (Ej: ${ejemplos[i] || 'Invitado'})`;
            
            container.innerHTML += `
                <div class="name-input-group">
                    <span class="name-input-badge">${i + 1}</span>
                    <input type="text" class="name-input-field" id="input-nombre-${i}" 
                           value="${valorPrevio}" placeholder="${placeholder}">
                </div>
            `;
        }

        modal.style.display = 'flex';
    };

    window.cerrarModalNombres = function() {
        document.getElementById('modal-nombres').style.display = 'none';
        if (nombresComensales.length !== totalPersonas) {
            cambiarModoDivision('iguales');
        }
    };

    window.confirmarNombresMesa = function() {
        const nuevosNombres = [];
        for (let i = 0; i < totalPersonas; i++) {
            const input = document.getElementById(`input-nombre-${i}`);
            let val = input ? input.value.trim() : '';
            if (!val) {
                val = i === 0 ? 'Tú' : `Persona ${i + 1}`;
            }
            nuevosNombres.push(val);
        }

        nombresComensales = nuevosNombres;
        localStorage.setItem('nombresComensales', JSON.stringify(nombresComensales));
        document.getElementById('modal-nombres').style.display = 'none';

        modoActual = 'item';
        comensalActivoIndex = 0;
        document.getElementById('btn-mode-equal').classList.remove('active');
        document.getElementById('btn-mode-item').classList.add('active');
        inicializarAsignaciones();
        actualizarVista();
    };

    // --- RENDERIZADO DE PESTAÑAS Y PLATOS ---
    function renderizarPestanasComensales() {
        if (modoActual !== 'item' || nombresComensales.length === 0) {
            dinersTabsContainer.style.display = 'none';
            btnEditNames.style.display = 'none';
            return;
        }

        dinersTabsContainer.style.display = 'flex';
        btnEditNames.style.display = 'inline-block';
        dinersTabsContainer.innerHTML = '';

        nombresComensales.forEach((nombre, idx) => {
            const montoPersona = calcularMontoPersona(idx);
            const activeClass = idx === comensalActivoIndex ? 'active' : '';
            dinersTabsContainer.innerHTML += `
                <button class="diner-tab-chip ${activeClass}" onclick="seleccionarComensalTab(${idx})">
                    <span>${nombre}</span>
                    <small>S/ ${montoPersona.toFixed(2)}</small>
                </button>
            `;
        });
    }

    window.seleccionarComensalTab = function(idx) {
        comensalActivoIndex = idx;
        actualizarVista();
    };

    function calcularMontoPersona(indicePersona) {
        if (!datosCuenta) return 0;
        if (modoActual === 'iguales') {
            return datosCuenta.total_mesa / totalPersonas;
        }
        let sub = 0;
        const mapa = asignacionesPorPersona[indicePersona] || {};
        datosCuenta.items.forEach(item => {
            const frac = mapa[item.id_detalle] || 0;
            sub += item.subtotal * frac;
        });
        return sub * 1.10; // Incluye 10% de recargo por servicio
    }

    function actualizarVista() {
        if (!datosCuenta) return;

        headerInfo.textContent = `Mesa 01 - ${totalPersonas} personas - Total S/ ${datosCuenta.total_mesa.toFixed(2)}`;
        renderizarPestanasComensales();
        itemsList.innerHTML = '';

        if (modoActual === 'iguales') {
            shareSubtitle.textContent = `Tu parte (1 de ${totalPersonas})`;
            labelTotalPagar.textContent = `Total a pagar`;

            datosCuenta.items.forEach((item, index) => {
                const colorDot = index % 2 === 0 ? 'dot-gold' : 'dot-green';
                const montoDividido = item.subtotal / totalPersonas;

                itemsList.innerHTML += `
                    <div class="bill-item-row">
                        <div class="bill-item-left">
                            <div class="dot ${colorDot}"></div>
                            <span>${item.cantidad > 1 ? item.cantidad + 'x ' : ''}${item.nombre} (1/${totalPersonas})</span>
                        </div>
                        <span class="bill-item-price">S/ ${montoDividido.toFixed(2)}</span>
                    </div>
                `;
            });
        } else {
            const nombreActivo = nombresComensales[comensalActivoIndex] || 'Tú';
            shareSubtitle.textContent = `Seleccionando para: ${nombreActivo} (Toca un plato para 1 o 1/2)`;
            labelTotalPagar.textContent = `Total de ${nombreActivo} (+10% serv.)`;

            const mapaActivo = asignacionesPorPersona[comensalActivoIndex] || {};

            datosCuenta.items.forEach((item, index) => {
                const miFraccion = mapaActivo[item.id_detalle] || 0;
                const ocupadoOtros = obtenerFraccionOcupadaPorOtros(item.id_detalle, comensalActivoIndex);
                const nombresOtros = obtenerNombresQueOcupan(item.id_detalle, comensalActivoIndex);
                const disponibleParaMi = 1 - ocupadoOtros;

                const colorDot = index % 2 === 0 ? 'dot-gold' : 'dot-green';

                // Caso 1: Plato bloqueado totalmente porque otro(s) ya tomaron el 100%
                if (disponibleParaMi <= 0) {
                    itemsList.innerHTML += `
                        <div class="bill-item-row item-locked">
                            <div class="bill-item-left">
                                <div class="dot" style="background-color: #B5B2AC;"></div>
                                <div>
                                    <span style="text-decoration: line-through; color: #9E9B95;">
                                        ${item.cantidad > 1 ? item.cantidad + 'x ' : ''}${item.nombre}
                                    </span>
                                    <small class="locked-badge">Separado por ${nombresOtros}</small>
                                </div>
                            </div>
                            <span class="bill-item-price">S/ 0.00</span>
                        </div>
                    `;
                } 
                // Caso 2: Plato disponible (entero o la mitad restante)
                else {
                    const montoMostrado = miFraccion > 0 ? (item.subtotal * miFraccion) : (item.subtotal * disponibleParaMi);
                    let etiquetaEstado = '';

                    if (miFraccion === 1) {
                        etiquetaEstado = ' (Completo)';
                    } else if (miFraccion === 0.5) {
                        etiquetaEstado = ocupadoOtros === 0.5 
                            ? ` (1/2 tuyo, 1/2 de ${nombresOtros})` 
                            : ' (1/2 seleccionado)';
                    } else {
                        etiquetaEstado = ocupadoOtros === 0.5 
                            ? ` (Queda 1/2 libre - ${nombresOtros})` 
                            : ' (Sin asignar)';
                    }

                    const estiloFila = miFraccion === 0 ? 'opacity: 0.5;' : 'font-weight: 600;';

                    itemsList.innerHTML += `
                        <div class="bill-item-row" style="${estiloFila}" onclick="alternarFraccionPlato(${item.id_detalle})">
                            <div class="bill-item-left">
                                <div class="dot ${colorDot}"></div>
                                <span>${item.cantidad > 1 ? item.cantidad + 'x ' : ''}${item.nombre}${etiquetaEstado}</span>
                            </div>
                            <span class="bill-item-price">S/ ${miFraccion > 0 ? montoMostrado.toFixed(2) : '0.00'}</span>
                        </div>
                    `;
                }
            });
        }

        const montoPestanaActiva = calcularMontoPersona(modoActual === 'iguales' ? 0 : comensalActivoIndex);
        const miMontoPersonal = calcularMontoPersona(0);

        myTotalEl.textContent = `S/ ${montoPestanaActiva.toFixed(2)}`;
        btnPayAmount.textContent = `S/ ${miMontoPersonal.toFixed(2)}`;
    }

    window.cambiarModoDivision = function(modo) {
        if (modo === 'item' && nombresComensales.length !== totalPersonas) {
            abrirModalNombres();
            return;
        }
        modoActual = modo;
        document.getElementById('btn-mode-equal').classList.toggle('active', modo === 'iguales');
        document.getElementById('btn-mode-item').classList.toggle('active', modo === 'item');
        actualizarVista();
    };

    // Alterna solo dentro de la fracción que queda disponible
    window.alternarFraccionPlato = function(idDetalle) {
        if (modoActual !== 'item') return;

        const ocupadoOtros = obtenerFraccionOcupadaPorOtros(idDetalle, comensalActivoIndex);
        const disponible = 1 - ocupadoOtros;

        // Si ya está 100% ocupado por otra persona, no permite seleccionarlo
        if (disponible <= 0) return;

        const actual = asignacionesPorPersona[comensalActivoIndex][idDetalle] || 0;

        if (disponible === 1) {
            // Si el plato está libre por completo: alterna 0 -> 1 (Entero) -> 0.5 (Mitad) -> 0
            if (actual === 0) asignacionesPorPersona[comensalActivoIndex][idDetalle] = 1;
            else if (actual === 1) asignacionesPorPersona[comensalActivoIndex][idDetalle] = 0.5;
            else asignacionesPorPersona[comensalActivoIndex][idDetalle] = 0;
        } else if (disponible === 0.5) {
            // Si otro comensal ya tomó la mitad (0.5): solo permite tomar el 0.5 restante o 0
            if (actual === 0) asignacionesPorPersona[comensalActivoIndex][idDetalle] = 0.5;
            else asignacionesPorPersona[comensalActivoIndex][idDetalle] = 0;
        }

        actualizarVista();
    };

    window.seleccionarMetodo = function(metodo) {
        metodoPago = metodo;
        document.getElementById('pill-efectivo').classList.toggle('active', metodo === 'efectivo');
        document.getElementById('pill-otro').classList.toggle('active', metodo === 'otro');
    };


    window.procesarPago = async function() {
        const miMonto = calcularMontoPersona(0);
        if (miMonto <= 0) {
            alert("Asigna al menos un plato a tu cuenta ('Tú') antes de continuar con el pago.");
            return;
        }

        const listaNombres = (modoActual === 'item' && nombresComensales.length === totalPersonas)
            ? nombresComensales
            : Array.from({ length: totalPersonas }, (_, i) => i === 0 ? 'Tú' : `Persona ${i + 1}`);

        // Todos inician en "pendiente" porque recién van a pasar por la pantalla de Métodos de pago
// En js/cuenta.js dentro de window.procesarPago:
        const payloadComensales = listaNombres.map((nombre, index) => {
            const montoCalculado = parseFloat(calcularMontoPersona(index).toFixed(2));
            return {
                nombre: nombre,
                es_usuario_principal: index === 0,
                total_a_pagar: montoCalculado,
                // Si el monto de un comensal es S/ 0.00, pasa directo a "pagado" sin pedir pago
                estado_pago: montoCalculado <= 0 ? "pagado" : "pendiente"
            };
        });

        try {
            const res = await fetch(`${API_URL}/api/pedidos/guardar-division`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    id_sesion_mesa: idSesionMesa,
                    comensales: payloadComensales
                })
            });

            if (!res.ok) throw new Error("No se pudo guardar la división");
            const data = await res.json();

            // Guardamos el ID de la cuenta individual de "Tú" y el monto exacto para la pasarela
            const miCuentaCreada = data.cuentas.find(c => c.es_usuario_principal) || data.cuentas[0];
            localStorage.setItem('idMiCuentaIndividual', miCuentaCreada.id_cuenta_individual);
            localStorage.setItem('montoAPagar', miMonto.toFixed(2));

            if (metodoPago === 'efectivo') {
                alert(`Se notificó al mozo para cobrar S/ ${miMonto.toFixed(2)} en efectivo.`);
                window.location.href = 'estado-pago.html';
            } else {
                // Redirige a la pantalla de Métodos de Pago (Yape/Plin y Tarjeta con Mercado Pago)
                window.location.href = 'pago.html';
            }
        } catch (error) {
            console.error("Error al procesar pago:", error);
            alert("Error conectando con el servidor al guardar la división.");
        }
    };

    cargarCuentaMesa();
});