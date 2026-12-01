const modal = document.getElementById('orderModal');

function showOrderModal(orderId) {
  fetch('/api/sales-data').then(function(response) {
    if (!response.ok) return;
    return response.json();
  }).then(function(data) {
    const order = data.sales.find(function(s) { return s.orderId === String(orderId); });
    if (!order) return;

    let html = '<table class="w-full text-xs">';
    html += '<thead><tr class="border-b border-slate-200 dark:border-slate-700">';
    html += '<th class="py-1.5 text-left font-semibold uppercase tracking-wide text-slate-500">Prodotto</th>';
    html += '<th class="py-1.5 text-left font-semibold uppercase tracking-wide text-slate-500">Riferimento</th>';
    html += '<th class="py-1.5 text-right font-semibold uppercase tracking-wide text-slate-500">Costo</th>';
    html += '<th class="py-1.5 text-right font-semibold uppercase tracking-wide text-slate-500">Qtà</th>';
    html += '</tr></thead><tbody class="divide-y divide-slate-100 dark:divide-slate-700">';

    for (let i = 0; i < order.items.length; i++) {
      const item = order.items[i];
      html += '<tr>';
      html += '<td class="py-1.5 font-medium text-slate-800 dark:text-slate-200">' + (item.productName || '—') + '</td>';
      html += '<td class="py-1.5 text-slate-500 dark:text-slate-400">' + (item.ecigReference || '—') + '</td>';
      html += '<td class="py-1.5 text-right font-medium text-slate-900 dark:text-white">' + item.itemPrice + ' €</td>';
      html += '<td class="py-1.5 text-right">' + item.quantity + '</td>';
      html += '</tr>';
    }

    html += '</tbody></table><div class="mt-3 flex justify-end text-sm font-semibold text-slate-900 dark:text-white">Totale: ' + order.total + ' €</div>';
    modalBody.innerHTML = html;
    modal.classList.remove('hidden');
  });
}

function closeOrderModal() {
  modal.classList.add('hidden');
}

// Chiudi con click fuori modale o tasto ESC.
modal.addEventListener('click', function(e) {
  if (e.target === modal) closeOrderModal();
});
document.addEventListener('keydown', function(e) { if (e.key === 'Escape') closeOrderModal(); });

window.showOrderModal = showOrderModal;
