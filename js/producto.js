document.addEventListener('DOMContentLoaded', () => {
    
    // 1. Recuperar los datos guardados del producto seleccionado
    const productoJSON = localStorage.getItem('productoSeleccionado');
    if (!productoJSON) {
        window.location.href = 'carta.html'; // Si no hay datos, lo regresamos a la carta
        return;
    }
    
    const producto = JSON.parse(productoJSON);
    let cantidad = 1;
    let precioBase = parseFloat(producto.precio_base);
    let totalAdicionales = 0;

    // Referencias DOM
    const title = document.getElementById('detail-title');
    const desc = document.getElementById('detail-desc');
    const optionsContainer = document.getElementById('options-container');
    const valQty = document.getElementById('val-qty');
    const btnAddCart = document.getElementById('btn-add-cart');

    // 2. Pintar información básica
    title.textContent = producto.nombre;
    desc.textContent = producto.descripcion || '';
    
    if (producto.imagen_url) {
        document.querySelector('.product-detail-header').style.background = `url(${producto.imagen_url}) center/cover no-repeat`;
    }

    // 3. Pintar Grupos de Opciones
    if (producto.grupos_opciones && producto.grupos_opciones.length > 0) {
        producto.grupos_opciones.forEach(grupo => {
            const esObligatorio = grupo.es_obligatorio;
            
            let htmlGrupo = `
                <div class="option-group" data-id="${grupo.ID_grupo_opcion}" data-required="${esObligatorio}">
                    <div class="option-group-header">
                        <span class="option-group-title">${grupo.nombre}</span>
                        ${esObligatorio ? `<span class="badge-required">Obligatorio</span>` : ''}
                    </div>
                    <p class="option-group-desc">Selecciona ${grupo.seleccion_maxima} opción(es)</p>
            `;

            grupo.opciones.forEach(opcion => {
                const precioAdicional = parseFloat(opcion.precio_adicional);
                const textoPrecio = precioAdicional > 0 ? `+ S/ ${precioAdicional.toFixed(2)}` : 'Incluido';

                htmlGrupo += `
                    <label class="option-row">
                        <div class="option-label">
                            <input type="radio" name="grupo_${grupo.ID_grupo_opcion}" value="${precioAdicional}" data-opcion-id="${opcion.ID_opcion}">
                            ${opcion.nombre}
                        </div>
                        <span class="option-price">${textoPrecio}</span>
                    </label>
                `;
            });

            htmlGrupo += `</div>`;
            optionsContainer.innerHTML += htmlGrupo;
        });

        // Escuchar cambios en los radio buttons para recalcular el precio
        const radios = optionsContainer.querySelectorAll('input[type="radio"]');
        radios.forEach(radio => {
            radio.addEventListener('change', calcularTotal);
        });
    }

    // 4. Calcular el precio total
    function calcularTotal() {
        totalAdicionales = 0;
        
        // Sumamos el valor de cada radio button que esté seleccionado
        const seleccionados = optionsContainer.querySelectorAll('input[type="radio"]:checked');
        seleccionados.forEach(radio => {
            totalAdicionales += parseFloat(radio.value);
        });

        const totalFinal = (precioBase + totalAdicionales) * cantidad;
        btnAddCart.textContent = `Agregar - S/ ${totalFinal.toFixed(2)}`;
    }

    // 5. Controles de cantidad (+ y -)
    document.getElementById('btn-plus').addEventListener('click', () => {
        cantidad++;
        valQty.textContent = cantidad;
        calcularTotal();
    });

    document.getElementById('btn-minus').addEventListener('click', () => {
        if (cantidad > 1) {
            cantidad--;
            valQty.textContent = cantidad;
            calcularTotal();
        }
    });

    // 6. Validar y agregar al carrito (ÚNICO EVENTO DE BOTÓN)
    btnAddCart.addEventListener('click', () => {
        
        // Verificar opciones obligatorias
        let faltaObligatorio = false;
        const grupos = document.querySelectorAll('.option-group');
        
        grupos.forEach(grupo => {
            if (grupo.getAttribute('data-required') === "true") {
                const name = `grupo_${grupo.getAttribute('data-id')}`;
                const seleccionado = document.querySelector(`input[name="${name}"]:checked`);
                if (!seleccionado) {
                    faltaObligatorio = true;
                }
            }
        });

        if (faltaObligatorio) {
            alert('Por favor, selecciona todas las opciones obligatorias antes de continuar.');
            return;
        }

        // Obtener el carrito actual de la memoria o crear uno vacío
        let carritoActual = JSON.parse(localStorage.getItem('carritoMesa')) || [];
        
        // Guardar el producto con su CANTIDAD EXACTA
        carritoActual.push({
            id: producto.ID_producto,
            nombre: producto.nombre,
            cantidad: cantidad, // <--- Aquí pasamos la cantidad al carrito
            precio: (precioBase + totalAdicionales) * cantidad,
            color: "dot-gold" 
        });

        // Guardar en memoria y regresar a la carta
        localStorage.setItem('carritoMesa', JSON.stringify(carritoActual));
        window.location.href = 'carta.html';
    });

    // Inicializar el total al cargar la pantalla
    calcularTotal();
});