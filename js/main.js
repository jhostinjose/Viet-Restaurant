document.addEventListener('DOMContentLoaded', () => {
    // Referencias a los elementos del DOM (Adultos)
    const valAdults = document.getElementById('val-adults');
    const btnMinusAdults = document.getElementById('btn-minus-adults');
    const btnPlusAdults = document.getElementById('btn-plus-adults');
    
    // Referencias a los elementos del DOM (Niños)
    const valKids = document.getElementById('val-kids');
    const btnMinusKids = document.getElementById('btn-minus-kids');
    const btnPlusKids = document.getElementById('btn-plus-kids');

    // Estado inicial
    let adultsCount = 1; // Mínimo 1 adulto requerido
    let kidsCount = 0;

    // --- Lógica para Adultos ---
    if(btnPlusAdults && btnMinusAdults) {
        btnPlusAdults.addEventListener('click', () => {
            adultsCount++;
            valAdults.textContent = adultsCount;
        });

        btnMinusAdults.addEventListener('click', () => {
            if (adultsCount > 1) { // Restricción: Nunca bajará de 1
                adultsCount--;
                valAdults.textContent = adultsCount;
            }
        });
    }

    // --- Lógica para Niños ---
    if(btnPlusKids && btnMinusKids) {
        btnPlusKids.addEventListener('click', () => {
            kidsCount++;
            valKids.textContent = kidsCount;
        });

        btnMinusKids.addEventListener('click', () => {
            if (kidsCount > 0) { // Los niños sí pueden llegar a 0
                kidsCount--;
                valKids.textContent = kidsCount;
            }
        });
    }
});
window.guardarPersonas = function() {
    // Leemos los números que están en la pantalla
    const adultos = parseInt(document.getElementById('val-adults').textContent);
    const ninos = parseInt(document.getElementById('val-kids').textContent);
    const total = adultos + ninos;
    
    // Guardamos el total en la memoria del navegador
    localStorage.setItem('totalPersonas', total);
    
    // Navegamos a la carta
    window.location.href = 'carta.html';
};