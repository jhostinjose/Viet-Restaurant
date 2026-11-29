document.addEventListener('DOMContentLoaded', () => {
    
    const API_URL = '[https://viet-restaurante.onrender.com](https://viet-restaurante.onrender.com)/api/menu'; 
    
    const categoriesContainer = document.getElementById('categories-container');
    const productsContainer = document.getElementById('products-container');
    const searchInput = document.querySelector('.search-bar');
    const tableInfo = document.querySelector('.table-info');
    
    let categoriaActiva = 1; 
    let todosLosProductos = []; // Guardará TODA la carta para no pedirla a cada rato
    let productosDeLaCategoria = []; // Guarda solo los de la pestaña actual
    
    // --- 1. MOSTRAR LA CANTIDAD DE PERSONAS ---
    const totalPersonas = localStorage.getItem('totalPersonas') || 1;
    const formatoPersonas = totalPersonas < 10 ? `0${totalPersonas}` : totalPersonas;
    tableInfo.textContent = `Mesa 01 - ${formatoPersonas} personas`;

    // --- 2. CARGAR CATEGORÍAS ---
    async function cargarCategorias() {
        try {
            const response = await fetch(`${API_URL}/categorias/`);
            if (!response.ok) throw new Error('Error en la red');
            const categoriasBD = await response.json();
            renderizarFiltros(categoriasBD);
        } catch (error) {
            console.error("Error al cargar categorías:", error);
        }
    }

    function renderizarFiltros(categorias) {
        categoriesContainer.innerHTML = '';
        categorias.forEach(cat => {
            const btn = document.createElement('button');
            // Usamos ID_categoria según tu esquema de Pydantic
            btn.className = `filter-btn ${cat.ID_categoria === categoriaActiva ? 'active' : ''}`;
            btn.textContent = cat.nombre;
            
            btn.addEventListener('click', () => {
                categoriaActiva = cat.ID_categoria;
                renderizarFiltros(categorias); 
                searchInput.value = ''; // Limpiamos el buscador al cambiar de pestaña
                filtrarProductosLocalmente(); // Filtramos sin llamar al backend
            });
            categoriesContainer.appendChild(btn);
        });
    }

    // --- 3. CARGAR PRODUCTOS (UNA SOLA VEZ) ---
    async function cargarProductos() {
        try {
            // Pedimos todos los productos de golpe
            const response = await fetch(`${API_URL}/productos/`);
            if (!response.ok) throw new Error('Error en la red');
            
            todosLosProductos = await response.json(); 
            filtrarProductosLocalmente(); // Aplicamos el filtro de la categoría 1
        } catch (error) {
            console.error("Error al cargar los productos:", error);
        }
    }

    // --- 4. LÓGICA DE FILTRADO LOCAL (PESTAÑAS) ---
    function filtrarProductosLocalmente() {
        // Filtramos la lista completa según el botón activo
        productosDeLaCategoria = todosLosProductos.filter(prod => prod.ID_categoria === categoriaActiva);
        renderizarProductos(productosDeLaCategoria);
    }

    function renderizarProductos(productos) {
        productsContainer.innerHTML = '';
        
        if (productos.length === 0) {
            productsContainer.innerHTML = '<p style="text-align:center; color:gray; width:100%; padding-top:20px;">No hay productos en esta categoría.</p>';
            return;
        }

        productos.forEach(prod => {
            const precioFormateado = parseFloat(prod.precio_base).toFixed(2);
            
            const htmlProducto = `
                <div class="product-card">
                    <div class="product-img">
                        ${prod.imagen_url ? `<img src="${prod.imagen_url}" alt="${prod.nombre}" style="width:100%; height:100%; border-radius:10px; object-fit:cover;">` : ''}
                    </div>
                    <div class="product-info">
                        <h3 class="product-title">${prod.nombre}</h3>
                        <p class="product-desc">${prod.descripcion || 'Sin descripción'}</p>
                        <div class="product-bottom">
                            <span class="product-price">S/ ${precioFormateado}</span>
                            <button class="btn-add">+</button>
                        </div>
                    </div>
                </div>
            `;
            productsContainer.innerHTML += htmlProducto;
        });
    }
    function renderizarProductos(productos) {
        productsContainer.innerHTML = '';
        
        if (productos.length === 0) {
            productsContainer.innerHTML = '<p style="text-align:center; color:gray; width:100%; padding-top:20px;">No hay productos en esta categoría.</p>';
            return;
        }

        productos.forEach(prod => {
            const precioFormateado = parseFloat(prod.precio_base).toFixed(2);
            
            // Creamos el contenedor del producto
            const card = document.createElement('div');
            card.className = 'product-card';
            
            card.innerHTML = `
                <div class="product-img">
                    ${prod.imagen_url ? `<img src="${prod.imagen_url}" alt="${prod.nombre}" style="width:100%; height:100%; border-radius:10px; object-fit:cover;">` : ''}
                </div>
                <div class="product-info">
                    <h3 class="product-title">${prod.nombre}</h3>
                    <p class="product-desc">${prod.descripcion || ''}</p>
                    <div class="product-bottom">
                        <span class="product-price">S/ ${precioFormateado}</span>
                        <button class="btn-add">+</button>
                    </div>
                </div>
            `;
            
            // Le damos la funcionalidad al botón "+"
            const btnAdd = card.querySelector('.btn-add');
            btnAdd.addEventListener('click', () => {
                // Guardamos el producto completo en memoria
                localStorage.setItem('productoSeleccionado', JSON.stringify(prod));
                window.location.href = 'producto.html'; // Vamos a la nueva pantalla
            });

            productsContainer.appendChild(card);
        });
    }

    // --- 5. LÓGICA DEL BUSCADOR ---
    searchInput.addEventListener('input', (e) => {
        const textoBuscado = e.target.value.toLowerCase();
        
        // Buscamos solo dentro de los productos de la pestaña activa
        const productosBuscados = productosDeLaCategoria.filter(prod => 
            prod.nombre.toLowerCase().includes(textoBuscado) || 
            (prod.descripcion && prod.descripcion.toLowerCase().includes(textoBuscado))
        );
        
        renderizarProductos(productosBuscados);
    });

    // --- 6. ACTUALIZAR BURBUJA DEL CARRITO ---
    function actualizarBadgeCarrito() {
        const carritoActual = JSON.parse(localStorage.getItem('carritoMesa')) || [];
        const badge = document.getElementById('cart-badge');
        
        if (badge) {
            badge.textContent = carritoActual.length;
            // Si el carrito está vacío, ocultamos la burbuja roja para un diseño más limpio
            badge.style.display = carritoActual.length > 0 ? 'flex' : 'none';
        }
    }

    // Llamamos a la función al cargar la página
    actualizarBadgeCarrito();

    cargarCategorias();
    cargarProductos();
});