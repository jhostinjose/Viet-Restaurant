document.addEventListener('DOMContentLoaded', () => {

    const API_URL = '[https://viet-restaurante.onrender.com](https://viet-restaurante.onrender.com)';

    // =========================================================
    // MERCADO PAGO
    // =========================================================

    // Tu PUBLIC KEY de prueba de Mercado Pago Developers
    const MP_PUBLIC_KEY = 'TEST-42013d09-6326-4d7d-b969-87dfe85a7929';

    const mp = new MercadoPago(MP_PUBLIC_KEY, {
        locale: 'es-PE'
    });


    // =========================================================
    // 1. DETECTAR SI INGRESÓ MEDIANTE UN QR PERSONALIZADO
    // =========================================================


    const params = new URLSearchParams(window.location.search);

    const cuentaURL = params.get('cuenta');
    const nombreURL = params.get('nombre');
    const montoURL = params.get('monto');


    // =========================================================
    // 2. DETERMINAR CUENTA Y MONTO
    // =========================================================

    const idCuentaIndividual = cuentaURL
        ? parseInt(cuentaURL)
        : (parseInt(localStorage.getItem('idMiCuentaIndividual')) || 1);


    const montoAPagar = montoURL
        ? parseFloat(montoURL)
        : (parseFloat(localStorage.getItem('montoAPagar')) || 51.75);


    // Nombre de la persona que está realizando el pago
    const nombrePagador = nombreURL || 'tu parte';


    // =========================================================
    // 3. ACTUALIZAR CABECERA
    // =========================================================

    const headerMesa = document.getElementById('pay-header-mesa');

    if (headerMesa) {

        const nombreNormalizado = nombrePagador
            .trim()
            .toLowerCase();

        if (
            nombreNormalizado === 'tú' ||
            nombreNormalizado === 'tu' ||
            nombreNormalizado === 'tu parte'
        ) {

            headerMesa.textContent = 'Mesa 01 / tu parte';

        } else {

            headerMesa.textContent =
                `Mesa 01 / parte de ${nombrePagador}`;

        }
    }


    // =========================================================
    // 4. ELEMENTOS DEL DOM
    // =========================================================

    const walletTotalEl =
        document.getElementById('wallet-total-amount');

    const btnCardText =
        document.getElementById('btn-card-text');

    const qrImage =
        document.getElementById('qr-image');

    const qrLoadingText =
        document.getElementById('qr-loading-text');


    // Billetera seleccionada por defecto
    let billeteraSeleccionada = 'Yape';


    // =========================================================
    // 5. MOSTRAR EL MONTO CORRECTO
    // =========================================================

    /*
        Esto hace que el monto mostrado sea el correspondiente
        a la persona que escaneó el QR.
    */

    if (walletTotalEl) {

        walletTotalEl.textContent =
            `S/ ${montoAPagar.toFixed(2)}`;

    }


    if (btnCardText) {

        btnCardText.textContent =
            `Pagar - S/ ${montoAPagar.toFixed(2)}`;

    }


    // =========================================================
    // 6. FORMATEO DE TARJETA
    // =========================================================

    const inputCardNumber =
        document.getElementById('cardNumber');

    const inputExpiration =
        document.getElementById('cardExpiration');


    if (inputCardNumber) {

        inputCardNumber.addEventListener('input', (e) => {

            let val = e.target.value
                .replace(/\D/g, '')
                .substring(0, 16);

            e.target.value =
                val.replace(/(\d{4})(?=\d)/g, '$1 ');

        });

    }


    if (inputExpiration) {

        inputExpiration.addEventListener('input', (e) => {

            let val = e.target.value
                .replace(/\D/g, '')
                .substring(0, 4);

            if (val.length >= 3) {

                e.target.value =
                    `${val.substring(0, 2)} / ${val.substring(2, 4)}`;

            } else {

                e.target.value = val;

            }

        });

    }


    // =========================================================
    // 7. CAMBIAR ENTRE YAPE/PLIN Y TARJETA
    // =========================================================

    window.cambiarTabMetodo = function (tab) {

        const esBilletera =
            (tab === 'billetera');


        const tabYapePlin =
            document.getElementById('tab-yape-plin');

        const tabTarjeta =
            document.getElementById('tab-tarjeta');


        const vistaBilletera =
            document.getElementById('vista-billetera');

        const vistaTarjeta =
            document.getElementById('vista-tarjeta');


        const btnActionBilletera =
            document.getElementById('btn-action-billetera');

        const btnActionTarjeta =
            document.getElementById('btn-action-tarjeta');


        if (tabYapePlin) {

            tabYapePlin.classList.toggle(
                'active',
                esBilletera
            );

        }


        if (tabTarjeta) {

            tabTarjeta.classList.toggle(
                'active',
                !esBilletera
            );

        }


        if (vistaBilletera) {

            vistaBilletera.style.display =
                esBilletera ? 'block' : 'none';

        }


        if (vistaTarjeta) {

            vistaTarjeta.style.display =
                esBilletera ? 'none' : 'block';

        }


        if (btnActionBilletera) {

            btnActionBilletera.style.display =
                esBilletera ? 'block' : 'none';

        }


        if (btnActionTarjeta) {

            btnActionTarjeta.style.display =
                esBilletera ? 'none' : 'block';

        }

    };


    // =========================================================
    // 8. SELECCIONAR YAPE / PLIN
    // =========================================================

    window.seleccionarBilletera = function (nombre) {

        billeteraSeleccionada = nombre;


        const btnSelectYape =
            document.getElementById('btn-select-yape');

        const btnSelectPlin =
            document.getElementById('btn-select-plin');


        if (btnSelectYape) {

            btnSelectYape.classList.toggle(
                'active',
                nombre === 'Yape'
            );

        }


        if (btnSelectPlin) {

            btnSelectPlin.classList.toggle(
                'active',
                nombre === 'Plin'
            );

        }


        generarQRMercadoPago();

    };


    // =========================================================
    // 9. GENERAR QR DE MERCADO PAGO
    // =========================================================

    async function generarQRMercadoPago() {

        try {

            if (qrImage) {

                qrImage.style.display = 'none';

            }


            if (qrLoadingText) {

                qrLoadingText.style.display = 'block';

            }


            // Enviar al backend el ID y monto correspondientes
            // a la persona que está pagando.

            const res = await fetch(
                `${API_URL}/api/pagos/preferencia-qr`,
                {
                    method: 'POST',

                    headers: {
                        'Content-Type': 'application/json'
                    },

                    body: JSON.stringify({

                        id_cuenta_individual:
                            idCuentaIndividual,

                        monto:
                            montoAPagar,

                        billetera:
                            billeteraSeleccionada

                    })

                }
            );


            const data = await res.json();


            /*
                Si el backend devuelve qr_content,
                utilizamos ese contenido.

                Si ocurre algún problema y no existe,
                generamos un contenido alternativo.
            */

            const contenidoQR =
                encodeURIComponent(
                    data.qr_content ||
                    `VIET-${idCuentaIndividual}-${montoAPagar}`
                );


            // Generar imagen QR
            if (qrImage) {

                qrImage.src =
                    `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${contenidoQR}`;


                qrImage.onload = () => {

                    if (qrLoadingText) {

                        qrLoadingText.style.display = 'none';

                    }


                    qrImage.style.display = 'block';

                };

            }

        } catch (error) {

            console.error(
                "Error generando QR:",
                error
            );


            if (qrLoadingText) {

                qrLoadingText.textContent =
                    "Toca aquí para simular pago QR";

            }

        }

    }


    // =========================================================
    // 10. SIMULAR / CONFIRMAR PAGO CON YAPE O PLIN
    // =========================================================

    window.simularEscaneoSandbox =
        async function () {

            const btn =
                document.getElementById(
                    'btn-action-billetera'
                );


            if (btn) {

                btn.textContent =
                    `Verificando ${billeteraSeleccionada}...`;

            }


            try {

                const res = await fetch(
                    `${API_URL}/api/pagos/confirmar-billetera`,
                    {

                        method: 'POST',

                        headers: {
                            'Content-Type':
                                'application/json'
                        },

                        body: JSON.stringify({

                            id_cuenta_individual:
                                idCuentaIndividual,

                            monto:
                                montoAPagar,

                            billetera:
                                billeteraSeleccionada

                        })

                    }
                );


                if (!res.ok) {
                    const errorData = await res.json().catch(() => ({}));
                    console.error("Detalle real del backend:", errorData);
                    throw new Error(errorData.detail || "Error al registrar pago de billetera");
                }


                // Pago confirmado
                window.location.href =
                    'estado-pago.html';

            } catch (error) {

                console.error(
                    "Error:",
                    error
                );


                alert(
                    "No se pudo confirmar el pago."
                );


                if (btn) {

                    btn.textContent =
                        "Verificar";

                }

            }

        };


    // =========================================================
    // 11. PROCESAR PAGO CON TARJETA
    // =========================================================

    window.pagarConTarjetaMP =
        async function () {

            // Obtener datos de tarjeta

            const rawCardNumber =
                inputCardNumber
                    ? inputCardNumber.value
                        .replace(/\s+/g, '')
                    : '';


            const expParts =
                inputExpiration
                    ? inputExpiration.value
                        .split('/')
                        .map(s => s.trim())
                    : [];


            const cvv =
                document.getElementById(
                    'securityCode'
                )?.value.trim() || '';


            const holderName =
                document.getElementById(
                    'cardholderName'
                )?.value.trim() || '';


            const guardarTarjeta =
                document.getElementById(
                    'saveCardCheck'
                )?.checked || false;


            // =================================================
            // VALIDAR DATOS
            // =================================================

            if (
                rawCardNumber.length < 15 ||
                expParts.length < 2 ||
                cvv.length < 3 ||
                !holderName
            ) {

                alert(
                    "Por favor, completa todos los datos de la tarjeta de prueba de Mercado Pago."
                );

                return;

            }


            const expMonth =
                expParts[0];


            const expYear =
                expParts[1].length === 2
                    ? `20${expParts[1]}`
                    : expParts[1];


            // Mostrar estado de procesamiento

            if (btnCardText) {

                btnCardText.textContent =
                    "Procesar pago";

            }


            try {

                // =================================================
                // 12. DETECTAR MARCA DE TARJETA
                // =================================================

                const bin =
                    rawCardNumber.substring(0, 6);


                const paymentMethods =
                    await mp.getPaymentMethods({
                        bin: bin
                    });


                if (
                    !paymentMethods.results ||
                    paymentMethods.results.length === 0
                ) {

                    throw new Error(
                        "Número de tarjeta de prueba no reconocido por Mercado Pago."
                    );

                }


                const paymentMethodId =
                    paymentMethods.results[0].id;


                const issuerId =
                    paymentMethods.results[0].issuer
                        ? String(
                            paymentMethods.results[0]
                                .issuer.id
                        )
                        : null;


                // =================================================
                // 13. CREAR TOKEN DE TARJETA
                // =================================================

                const tokenResponse =
                    await mp.createCardToken({

                        cardNumber:
                            rawCardNumber,

                        cardholderName:
                            holderName,

                        cardExpirationMonth:
                            expMonth,

                        cardExpirationYear:
                            expYear,

                        securityCode:
                            cvv,

                        identificationType:
                            'DNI',

                        identificationNumber:
                            '12345678'

                    });


                if (
                    !tokenResponse ||
                    !tokenResponse.id
                ) {

                    throw new Error(
                        "Mercado Pago no pudo tokenizar la tarjeta. Revisa tus credenciales TEST."
                    );

                }


                // =================================================
                // 14. ENVIAR PAGO AL BACKEND
                // =================================================

                const res =
                    await fetch(
                        `${API_URL}/api/pagos/procesar-tarjeta`,
                        {

                            method: 'POST',

                            headers: {
                                'Content-Type':
                                    'application/json'
                            },

                            body: JSON.stringify({

                                token:
                                    tokenResponse.id,

                                payment_method_id:
                                    paymentMethodId,

                                issuer_id:
                                    issuerId,

                                installments:
                                    1,
                                monto:
                                    montoAPagar,
                                id_cuenta_individual:
                                    idCuentaIndividual,

                                guardar_tarjeta:
                                    guardarTarjeta,

                                ultimos_cuatro:
                                    rawCardNumber.slice(-4),

                                vencimiento:
                                    `${expMonth}/${expParts[1]}`

                            })

                        }
                    );


                const result =
                    await res.json();


                // =================================================
                // 15. VERIFICAR RESPUESTA DEL BACKEND
                // =================================================

                if (!res.ok) {

                    const detalle =
                        result.detail?.mp_error ||
                        result.detail?.status_detail ||
                        "Pago rechazado";


                    throw new Error(detalle);

                }


                // =================================================
                // 16. PAGO APROBADO
                // =================================================

                window.location.href =
                    'estado-pago.html';


            } catch (error) {

                console.error(
                    "Error en pasarela Mercado Pago:",
                    error
                );


                alert(
                    `Mercado Pago Sandbox: ${
                        error.message ||
                        'Verifica tu Public Key TEST y usa una tarjeta oficial con titular APRO.'
                    }`
                );


                if (btnCardText) {

                    btnCardText.textContent =
                        `Pagar - S/ ${montoAPagar.toFixed(2)}`;

                }

            }

        };

    generarQRMercadoPago();

});