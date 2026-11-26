// Gestione tab (Descrizione / Scheda Tecnica) e selettore quantità +/-

(function () {
  if (typeof document === "undefined") return;

  // --- Tab (Descrizione / Scheda Tecnica) ---
  const tabBtns = document.querySelectorAll('.tab-btn');
  const tabContents = Array.from(document.querySelectorAll('.tab-content'));

  if (tabBtns.length === 1) {
    tabBtns[0].classList.add('active');
    tabContents[0].style.display = 'block';
  }

  tabBtns.forEach((btn, i) => {
    btn.addEventListener('click', () => {
      tabBtns.forEach(b => { b.classList.remove('active'); b.classList.add('border-transparent'); b.classList.remove('text-brand-yellow'); });
      tabContents.forEach(tc => { tc.style.display = 'none'; });
      btn.classList.add('active');
      btn.classList.remove('border-transparent');
      btn.classList.add('text-brand-yellow');
      tabContents[i].style.display = 'block';
    });
  });

  // Gallery thumbnails (cambio immagine principale cliccando miniatura)
  const mainImg = document.getElementById('mainImage');
  if (mainImg) {
    const thumbs = mainImg.closest('.rounded-2xl')?.querySelectorAll('img');
    if (thumbs && thumbs.length > 1) {
      for (let i = 1; i < thumbs.length; i++) {
        thumbs[i].addEventListener('click', () => { mainImg.src = thumbs[i].src; });
      }
    }
  }

  // ---- Quantità +/- (pulsanti + input manuale) con clamp a [1, max] ----
  const qtyInput = document.getElementById('qtyInput');
  if (qtyInput) {
    function maxVal() { return parseInt(String(qtyInput.max), 10) || 10; }
    function clamp(v) { return Math.min(maxVal(), Math.max(1, v)); }

    function currentValue() {
      var cur = parseInt(String(qtyInput.value), 10);
      return isNaN(cur) ? 1 : cur;
    }

    var qtyPlus = document.getElementById('qtyPlus');
    if (qtyPlus) {
      qtyPlus.addEventListener('click', function () { qtyInput.value = String(clamp(currentValue() + 1)); });
    }

    var qtyMinus = document.getElementById('qtyMinus');
    if (qtyMinus) {
      qtyMinus.addEventListener('click', function () { qtyInput.value = String(clamp(currentValue() - 1)); });
    }

    // Input manuale: se il valore digitato supera max, lo riporto a max.
    qtyInput.addEventListener('input', function () {
      var cur = currentValue();
      if (cur > maxVal()) qtyInput.value = String(maxVal());
      else if (cur < 1) qtyInput.value = '1';
    });

    // Al blur/loss of focus assicura che il valore resti nel range.
    qtyInput.addEventListener('change', function () { qtyInput.value = String(clamp(currentValue())); });
  }
})();
