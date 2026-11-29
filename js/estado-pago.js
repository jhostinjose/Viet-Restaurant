document.addEventListener('DOMContentLoaded', () => {
    const API_URL = '[https://viet-restaurante.onrender.com](https://viet-restaurante.onrender.com)';
    const idSesionMesa = parseInt(localStorage.getItem('idSesionMesa')) || 1;

    const headerInfo = document.getElementById('status-header-info');
    const amountPaidText = document.getElementById('amount-paid-text');
    const amountTotalText = document.getElementById('amount-total-text');
    const progressBarFill = document.getElementById('progress-bar-fill');
    const peoplePaidText = document.getElementById('people-paid-text');
    const dinersList = document.getElementById('diners-status-list');
    const autoCloseText = document.getElementById('auto-close-text');

    const avatarColors = ['avatar-gold', 'avatar-green', 'avatar-red', 'avatar-gold', 'avatar-green'];
    let datosEstadoGlobal = null;
    let listaCuentasActual = [];
    let tipoComprobanteActual = 'boleta'; // 'boleta' o 'factura'

    function obtenerIniciales(nombre, index) {
        if (index === 0 || nombre.toLowerCase() === 'tú' || nombre.toLowerCase() === 'tu') {
            return 'Tú';
        }
        const partes = nombre.trim().split(' ');
        if (partes.length >= 2) {
            return (partes[0][0] + partes[1][0]).toUpperCase();
        }
        return nombre.substring(0, 2).toUpperCase();
    }

    async function cargarEstadoPago() {
        try {
            const res = await fetch(`${API_URL}/api/pedidos/estado-pago/${idSesionMesa}`);
            if (!res.ok) return;
            const data = await res.json();
            datosEstadoGlobal = data;
            listaCuentasActual = data.cuentas || [];

            // Autoliquidar cuentas en S/ 0.00 para que nunca pidan pago
            for (const c of listaCuentasActual) {
                if (c.total_a_pagar <= 0 && c.estado_pago !== 'pagado') {
                    await fetch(`${API_URL}/api/pedidos/pagar-individual/${c.id_cuenta_individual}`, { method: 'PUT' });
                    c.estado_pago = 'pagado';
                    data.personas_pagadas += 1;
                }
            }

            if (headerInfo) headerInfo.textContent = `Mesa 01 - ${data.total_personas} personas`;
            if (amountPaidText) amountPaidText.textContent = `S/ ${data.total_pagado.toFixed(2)} pagado`;
            if (amountTotalText) amountTotalText.textContent = `de S/ ${data.total_mesa.toFixed(2)}`;

            const porcentaje = data.total_mesa > 0
                ? Math.min(100, Math.round((data.total_pagado / data.total_mesa) * 100))
                : 100;
            if (progressBarFill) progressBarFill.style.width = `${porcentaje}%`;

            if (peoplePaidText) {
                peoplePaidText.textContent = `${data.personas_pagadas} de ${data.total_personas} personas ya completo su pago`;
            }
            if (autoCloseText) {
                autoCloseText.textContent = `La mesa se cierra automáticamente y se genera la boleta consolidada cuando los ${data.total_personas} completen su pago.`;
            }

            if (dinersList) {
                dinersList.innerHTML = '';

                listaCuentasActual.forEach((cuenta, index) => {
                    const iniciales = obtenerIniciales(cuenta.nombre, index);
                    const colorClase = avatarColors[index % avatarColors.length];
                    const esMontoCero = cuenta.total_a_pagar <= 0;
                    const esPagado = cuenta.estado_pago === 'pagado' || esMontoCero;
                    const nombreSeguro = cuenta.nombre.replace(/'/g, "\\'");

                    const textoBadge = esMontoCero ? 'Sin cargo' : (esPagado ? 'Pagado' : 'Pendiente');

                    dinersList.innerHTML += `
                        <div class="diner-status-row">
                            <div class="diner-status-main">
                                <div class="diner-info-left">
                                    <div class="diner-avatar ${colorClase}">${iniciales}</div>
                                    <div>
                                        <div class="diner-name">${cuenta.nombre}</div>
                                        <div class="diner-amount">S/ ${cuenta.total_a_pagar.toFixed(2)}</div>
                                    </div>
                                </div>
                                <button class="status-badge ${esPagado ? 'badge-paid' : 'badge-pending'}"
                                        onclick="${!esPagado ? `mostrarQRComensal(${cuenta.id_cuenta_individual}, '${nombreSeguro}', ${cuenta.total_a_pagar})` : ''}">
                                    ${textoBadge}
                                </button>
                            </div>
                            ${!esPagado ? `
                                <div class="diner-reminder-row">
                                    <button class="btn-send-reminder" onclick="mostrarQRComensal(${cuenta.id_cuenta_individual}, '${nombreSeguro}', ${cuenta.total_a_pagar})">
                                        Generar QR de pago / Recordar ->
                                    </button>
                                </div>
                            ` : ''}
                        </div>
                    `;
                });
            }

            // Si el modal de comprobante está abierto, refrescamos sus montos
            const modalComp = document.getElementById('modal-comprobante');
            if (modalComp && modalComp.style.display === 'flex') {
                renderizarDatosComprobante();
            }
        } catch (error) {
            console.error("Error al consultar estado de pago:", error);
        }
    }

    // --- 1. QR INDIVIDUAL POR COMENSAL ---
    function mostrarQRComensal(idCuenta, nombre, monto) {
        if (monto <= 0) return;

        const modal = document.getElementById('modal-qr-comensal');
        const titleEl = document.getElementById('qr-modal-title');
        const amountEl = document.getElementById('qr-modal-amount');
        const qrImg = document.getElementById('qr-person-img');
        const btnIrPago = document.getElementById('btn-ir-pago-comensal');

        const basePath = window.location.origin + window.location.pathname.replace('estado-pago.html', '');
        const urlPersonalizada = `${basePath}pago.html?cuenta=${idCuenta}&nombre=${encodeURIComponent(nombre)}&monto=${monto.toFixed(2)}`;

        if (titleEl) titleEl.textContent = `Parte de ${nombre}`;
        if (amountEl) amountEl.textContent = `Total a pagar: S/ ${monto.toFixed(2)}`;
        if (qrImg) qrImg.src = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(urlPersonalizada)}`;

        if (btnIrPago) {
            btnIrPago.textContent = `Ir a pagar como ${nombre} (S/ ${monto.toFixed(2)})`;
            btnIrPago.onclick = () => {
                window.location.href = urlPersonalizada;
            };
        }

        if (modal) modal.style.display = 'flex';
    }

    function cerrarModalQRComensal() {
        const modal = document.getElementById('modal-qr-comensal');
        if (modal) modal.style.display = 'none';
    }

    function recordarATodos() {
        const pendiente = listaCuentasActual.find(c => c.estado_pago !== 'pagado' && c.total_a_pagar > 0);
        if (pendiente) {
            mostrarQRComensal(pendiente.id_cuenta_individual, pendiente.nombre, pendiente.total_a_pagar);
        } else {
            alert("¡Todos los comensales con saldo pendiente ya completaron su pago!");
        }
    }

    // --- 2. BOLETA / FACTURA ELECTRÓNICA ---
    function renderizarDatosComprobante() {
        const alcance = document.querySelector('input[name="alcanceComprobante"]:checked')?.value || 'individual';
        const docTitle = document.getElementById('receipt-doc-title');
        const serieNum = document.getElementById('receipt-serie-num');
        const dateEl = document.getElementById('receipt-date');
        const clientNameEl = document.getElementById('receipt-client-name');
        const rucRow = document.getElementById('receipt-ruc-row');
        const clientDocEl = document.getElementById('receipt-client-doc');
        const itemsContainer = document.getElementById('receipt-items-container');

        const docVal = document.getElementById('input-doc-cliente')?.value.trim() || '';
        const razonVal = document.getElementById('input-nombre-fiscal')?.value.trim() || '';

        if (dateEl) dateEl.textContent = new Date().toLocaleString('es-PE');

        if (tipoComprobanteActual === 'factura') {
            if (docTitle) docTitle.textContent = 'FACTURA ELECTRÓNICA';
            if (serieNum) serieNum.textContent = `F001 - 000${idSesionMesa}89`;
            if (clientNameEl) clientNameEl.textContent = razonVal !== '' ? razonVal : '— (Escribe la Razón Social arriba)';
            if (rucRow) rucRow.style.display = 'block';
            if (clientDocEl) clientDocEl.textContent = docVal !== '' ? docVal : '— (Escribe el RUC arriba)';
        } else {
            if (docTitle) docTitle.textContent = 'BOLETA DE VENTA ELECTRÓNICA';
            if (serieNum) serieNum.textContent = `B001 - 000${idSesionMesa}89`;
            if (clientNameEl) clientNameEl.textContent = docVal !== '' ? `DNI: ${docVal}` : 'Cliente Varios';
            if (rucRow) rucRow.style.display = 'none';
        }

        if (!itemsContainer) return;
        itemsContainer.innerHTML = '';
        let montoTotalComprobante = 0;

        if (alcance === 'individual') {
            const montoGuardado = parseFloat(localStorage.getItem('montoAPagar')) || 0;
            const miCuenta = listaCuentasActual[0] || { nombre: 'Tú', total_a_pagar: montoGuardado };
            montoTotalComprobante = miCuenta.total_a_pagar;
            itemsContainer.innerHTML = `
                <div class="receipt-row">
                    <span>1x Consumo en mesa (${miCuenta.nombre})</span>
                    <span>S/ ${montoTotalComprobante.toFixed(2)}</span>
                </div>
            `;
        } else {
            montoTotalComprobante = datosEstadoGlobal ? datosEstadoGlobal.total_mesa : 0;
            listaCuentasActual.forEach(c => {
                if (c.total_a_pagar > 0) {
                    itemsContainer.innerHTML += `
                        <div class="receipt-row">
                            <span>Porción de cuenta (${c.nombre})</span>
                            <span>S/ ${c.total_a_pagar.toFixed(2)}</span>
                        </div>
                    `;
                }
            });
        }

        const consumoSinServicio = montoTotalComprobante / 1.10;
        const recargoServicio = montoTotalComprobante - consumoSinServicio;
        const opGravada = consumoSinServicio / 1.18;
        const igv = consumoSinServicio - opGravada;

        const elGravada = document.getElementById('receipt-op-gravada');
        const elIgv = document.getElementById('receipt-igv');
        const elServ = document.getElementById('receipt-servicio');
        const elTotal = document.getElementById('receipt-total-final');

        if (elGravada) elGravada.textContent = `S/ ${opGravada.toFixed(2)}`;
        if (elIgv) elIgv.textContent = `S/ ${igv.toFixed(2)}`;
        if (elServ) elServ.textContent = `S/ ${recargoServicio.toFixed(2)}`;
        if (elTotal) elTotal.textContent = `S/ ${montoTotalComprobante.toFixed(2)}`;
    }

    function verComprobante() {
        const modal = document.getElementById('modal-comprobante');
        if (modal) modal.style.display = 'flex';
        renderizarDatosComprobante();
    }

    async function cerrarModalComprobante() {
        const modal = document.getElementById('modal-comprobante');
        if (modal) modal.style.display = 'none';

        const todosPagaron = datosEstadoGlobal &&
                             datosEstadoGlobal.total_personas > 0 &&
                             datosEstadoGlobal.personas_pagadas >= datosEstadoGlobal.total_personas;

        if (todosPagaron) {
            const confirmarSalida = confirm(
                "¡Todos los pagos de la Mesa 01 están completos! ¿Deseas finalizar y cerrar la mesa?"
            );

            if (confirmarSalida) {
                try {
                    const res = await fetch(`${API_URL}/api/pedidos/liberar-mesa/${idSesionMesa}`, {
                        method: 'POST'
                    });
                    const dataNueva = await res.json();

                    if (dataNueva.nueva_sesion_id) {
                        localStorage.setItem('idSesionMesa', dataNueva.nueva_sesion_id);
                        console.log("Nueva sesión de mesa:", dataNueva.nueva_sesion_id);
                    }
                } catch (e) {
                    console.error("Error liberando mesa:", e);
                }

                localStorage.removeItem('carritoMesa');
                localStorage.removeItem('nombresComensales');
                localStorage.removeItem('montoAPagar');
                localStorage.removeItem('idMiCuentaIndividual');
                localStorage.removeItem('idPedidoActivo');
                localStorage.removeItem('totalPersonas');

                window.location.href = 'index.html';
            }
        }
    }

    function cambiarTipoComprobante(tipo) {
        tipoComprobanteActual = tipo;
        document.getElementById('tab-boleta')?.classList.toggle('active', tipo === 'boleta');
        document.getElementById('tab-factura')?.classList.toggle('active', tipo === 'factura');

        const inputDoc = document.getElementById('input-doc-cliente');
        const inputNombre = document.getElementById('input-nombre-fiscal');

        if (tipo === 'factura') {
            if (inputDoc) inputDoc.placeholder = "RUC de 11 dígitos (Obligatorio)";
            if (inputNombre) {
                inputNombre.placeholder = "Razón Social de la empresa";
                inputNombre.style.display = 'block';
            }
        } else {
            if (inputDoc) inputDoc.placeholder = "DNI (Opcional - Cero Fricción)";
            if (inputNombre) inputNombre.style.display = 'none';
        }
        renderizarDatosComprobante();
    }

    function obtenerDatosTicketActual() {
        const tipo = document.getElementById('receipt-doc-title')?.textContent || 'COMPROBANTE ELECTRÓNICO';
        const serie = document.getElementById('receipt-serie-num')?.textContent || '';
        const fecha = document.getElementById('receipt-date')?.textContent || '';
        const cliente = document.getElementById('receipt-client-name')?.textContent || 'Cliente Varios';
        const rucVisible = document.getElementById('receipt-ruc-row')?.style.display !== 'none';
        const ruc = rucVisible ? (document.getElementById('receipt-client-doc')?.textContent || '') : '';
        const opGravada = document.getElementById('receipt-op-gravada')?.textContent || 'S/ 0.00';
        const igv = document.getElementById('receipt-igv')?.textContent || 'S/ 0.00';
        const servicio = document.getElementById('receipt-servicio')?.textContent || 'S/ 0.00';
        const total = document.getElementById('receipt-total-final')?.textContent || 'S/ 0.00';

        const filas = Array.from(document.querySelectorAll('#receipt-items-container .receipt-row'))
            .map(row => {
                const spans = row.querySelectorAll('span');
                return `- ${spans[0]?.textContent || ''}: ${spans[1]?.textContent || ''}`;
            });

        return {
            tipo,
            serie,
            fecha,
            cliente,
            ruc,
            opGravada,
            igv,
            servicio,
            total,
            detalle: filas.join('\n')
        };
    }

    async function generarImagenComprobante() {
        if (typeof html2canvas === 'undefined') {
            throw new Error("Falta agregar el script de html2canvas en estado-pago.html");
        }
        const ticketEl = document.getElementById('printable-receipt');
        const canvas = await html2canvas(ticketEl, {
            scale: 2,
            backgroundColor: '#FFFFFF',
            useCORS: true
        });
        const base64 = canvas.toDataURL('image/png');
        const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
        return { base64, blob };
    }

    async function enviarPorCorreo() {
        const inputEmail = document.getElementById('input-email-comprobante');
        const correo = inputEmail?.value.trim() || '';

        if (!correo || !correo.includes('@')) {
            alert("Ingresa un correo electrónico válido.");
            return;
        }

        const btn = document.querySelector('.btn-send-email');
        const textoOriginal = btn ? btn.textContent : 'Enviar';
        if (btn) {
            btn.disabled = true;
            btn.textContent = 'Enviando...';
        }

        try {
            const d = obtenerDatosTicketActual();
            const { base64 } = await generarImagenComprobante();

            const res = await fetch(`${API_URL}/api/pagos/enviar-comprobante`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    correo_destino: correo,
                    tipo: d.tipo,
                    serie: d.serie,
                    fecha: d.fecha,
                    cliente: d.cliente,
                    ruc: d.ruc,
                    detalle: d.detalle,
                    op_gravada: d.opGravada,
                    igv: d.igv,
                    servicio: d.servicio,
                    total: d.total,
                    imagen_base64: base64
                })
            });

            const data = await res.json();
            if (!res.ok) throw new Error(data.detail || "No se pudo enviar el correo");

            alert(`¡Listo! Comprobante enviado a ${correo}`);
            if (inputEmail) inputEmail.value = '';
        } catch (error) {
            console.error("Error enviando correo:", error);
            alert(`Error: ${error.message}`);
        } finally {
            if (btn) {
                btn.disabled = false;
                btn.textContent = textoOriginal;
            }
        }
    }

    async function compartirComprobante() {
        try {
            const d = obtenerDatosTicketActual();
            const nombreArchivo = `Comprobante_VIET_${d.serie.replace(/\s+/g, '')}.png`;
            const { blob } = await generarImagenComprobante();
            const archivo = new File([blob], nombreArchivo, { type: 'image/png' });

            // En celulares / navegadores compatibles: envía la imagen directa a WhatsApp
            if (navigator.canShare && navigator.canShare({ files: [archivo] })) {
                await navigator.share({
                    title: `Comprobante VIET (${d.serie})`,
                    text: `Comprobante de consumo - Restaurante VIET (${d.total})`,
                    files: [archivo]
                });
                return;
            }

            // En PC: copia la imagen al portapapeles y descarga el PNG para pegarlo en WhatsApp Web
            let copiado = false;
            if (navigator.clipboard && window.ClipboardItem) {
                try {
                    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
                    copiado = true;
                } catch (_) {}
            }

            const link = document.createElement('a');
            link.href = URL.createObjectURL(blob);
            link.download = nombreArchivo;
            link.click();

            alert(
                copiado
                    ? "¡Comprobante copiado y descargado como imagen!\nAbre WhatsApp y presiona Ctrl + V en el chat para enviarlo."
                    : "¡Comprobante descargado como imagen PNG! Adjúntalo directamente en WhatsApp."
            );
        } catch (error) {
            console.error("Error compartiendo comprobante:", error);
            alert(`No se pudo generar la imagen: ${error.message}`);
        }
    }

    function descargarImprimirPDF() {
        if (tipoComprobanteActual === 'factura') {
            const ruc = document.getElementById('input-doc-cliente')?.value.trim() || '';
            if (ruc.length !== 11) {
                alert("Por favor, ingresa un RUC de 11 dígitos antes de descargar la Factura.");
                return;
            }
        }
        window.print();
    }

    // Eventos en tiempo real al escribir DNI/RUC o Razón Social
    document.getElementById('input-doc-cliente')?.addEventListener('input', renderizarDatosComprobante);
    document.getElementById('input-nombre-fiscal')?.addEventListener('input', renderizarDatosComprobante);

    // Exponer todas las funciones globalmente para los botones onclick del HTML
    window.mostrarQRComensal = mostrarQRComensal;
    window.cerrarModalQRComensal = cerrarModalQRComensal;
    window.recordarATodos = recordarATodos;
    window.verComprobante = verComprobante;
    window.cerrarModalComprobante = cerrarModalComprobante;
    window.cambiarTipoComprobante = cambiarTipoComprobante;
    window.renderizarDatosComprobante = renderizarDatosComprobante;
    window.enviarPorCorreo = enviarPorCorreo;
    window.descargarImprimirPDF = descargarImprimirPDF;
    window.compartirComprobante = compartirComprobante;

    cargarEstadoPago();
    setInterval(cargarEstadoPago, 3500);
});