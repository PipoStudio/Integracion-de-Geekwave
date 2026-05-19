// En tu archivo JS de pago
async function iniciarPago() {
    const cart = JSON.parse(localStorage.getItem('geekwave_cart'));
    
    const response = await fetch('/.netlify/functions/process-payment', {
        method: 'POST',
        body: JSON.stringify({
            email: "usuario@ejemplo.com", // Obtenido de tu auth de Supabase
            items: cart // Envíamos solo IDs y cantidades
        })
    });
    
    const data = await response.json();
    window.location.href = data.urlPagoWompi;
}