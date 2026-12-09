(() => {
  const clamp = (n, low = 0, high = 1) => Math.max(low, Math.min(high, n));
  const smooth = n => { const t = clamp(n); return t * t * (3 - 2 * t); };
  const samples = 21;
  const feather = .066;
  const at = k => k / (samples - 1);

  function mount(table, { dishes, dialog, reduced = matchMedia('(prefers-reduced-motion: reduce)') }) {
    const pin = table.querySelector('.table-pin');
    const stage = table.querySelector('.photo-stage');
    const expand = stage.querySelector('.expand');
    const choices = table.querySelector('.dish-choices');
    const counter = table.querySelector('.counter');
    const first = stage.querySelector('img');
    const count = dishes.length;
    const empty = () => dishes.map(() => Array(samples).fill(0));
    const single = index => { const weights = empty(); weights[index].fill(1); return weights; };
    const layers = [], buttons = [];
    let displayed = single(0), shifts = Array(count).fill(0), magnification = 1, journey = 0;
    let position = 0, selected = -1, direct = null, frame = 0;

    // Sample the soft edge across the picture. Keeping the contributions to each
    // column lets a second tap start from exactly what was visible on the first.
    function reveal(t, x, direction) {
      if (t <= 0 || t >= 1) return clamp(t);
      const coordinate = direction < 0 ? x : 1 - x;
      const edge = 1 + feather - (1 + 2 * feather) * t;
      return smooth((coordinate - edge + feather) / (2 * feather));
    }
    function offsets(oldIndex, newIndex, t, direction) {
      const result = Array(count).fill(0);
      if (t <= 0 || t >= 1) return result;
      const side = direction < 0 ? 1 : -1;
      const edge = 1 + feather - (1 + 2 * feather) * t;
      // Adjacent photographs overlap in their slate margins, beyond either plate.
      result[oldIndex] = -side * .76 * (1 - clamp(edge + feather));
      result[newIndex] = side * .76 * clamp(edge - feather);
      return result;
    }
    function over(base, index, progress, direction) {
      return base.map((weights, i) => weights.map((amount, k) => {
        const blend = reveal(progress, at(k), direction);
        return amount * (1 - blend) + (i === index ? blend : 0);
      }));
    }
    function setCurrent(index) {
      if (index === selected) return;
      selected = index;
      buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
      counter.textContent = String(index + 1).padStart(2, '0') + ' / ' + String(count).padStart(2, '0');
      stage.setAttribute('aria-label', 'Enlarge ' + dishes[index].name);
      table.dataset.dish = String(index);
    }
    function paint(weights, scale, indicator, offsets) {
      // Keep the current exposure while the requested original is still decoding.
      for (let i = 0; i < count; i++) {
        if (weights[i].some(n => n > .001) && !layers[i].ready) return false;
      }
      displayed = weights; shifts = offsets; magnification = scale; journey = indicator;
      const totals = Array(samples).fill(0);
      let hasBase = false;
      for (let i = 0; i < count; i++) {
        const part = layers[i], row = weights[i];
        const visible = row.some(n => n > .0001);
        part.node.hidden = !visible;
        if (!visible) continue;
        part.node.style.setProperty('--dish-x', (100 * offsets[i]).toFixed(3) + '%');
        let mask = 'none';
        if (hasBase) {
          const stops = row.map((weight, k) => {
            const sum = totals[k] + weight;
            const alpha = sum > .00001 ? weight / sum : 0;
            return 'rgba(0,0,0,' + alpha.toFixed(3) + ') ' + (100 * at(k)) + '%';
          });
          mask = 'linear-gradient(90deg,' + stops.join(',') + ')';
        }
        if (part.mask !== mask) {
          part.node.style.maskImage = mask;
          part.node.style.webkitMaskImage = mask;
          part.mask = mask;
        }
        for (let k = 0; k < samples; k++) totals[k] += row[k];
        hasBase = true;
      }
      stage.style.setProperty('--dish-scale', scale.toFixed(5));
      table.style.setProperty('--journey', ((indicator + 1) / count).toFixed(5));
      return true;
    }
    function scrub(pos) {
      const left = Math.floor(pos), right = Math.min(count - 1, left + 1);
      const local = pos - left;
      // More than half of each interval belongs to a fully resolved photograph.
      const t = reduced.matches ? Number(local >= .5) : smooth((local - .26) / .48);
      const weights = right === left || t === 0 ? single(left) : t === 1 ? single(right) : over(single(left), right, t, -1);
      const scale = reduced.matches ? 1 : 1 + .018 * Math.sin(Math.PI * t) ** 2;
      if (!paint(weights, scale, pos, offsets(left, right, t, -1))) return;
      // Small direction changes around the midpoint keep the selected name steady.
      if (t < .40 || left === right) setCurrent(left);
      else if (t > .60) setCurrent(right);
      else if (selected !== left && selected !== right) setCurrent(t < .5 ? left : right);
    }
    function update(fraction) {
      if (!table.classList.contains('scrub')) return;
      const next = clamp((fraction - .09) / .82) * (count - 1);
      if (direct) {
        if (Math.abs(next - direct.index) < .045) return;
        cancelAnimationFrame(frame); direct = null;
      }
      if (Math.abs(next - position) < .00005) return;
      position = next; scrub(position);
    }
    function anchor(index) {
      const top = window.scrollY + table.getBoundingClientRect().top;
      const distance = Math.max(1, table.offsetHeight - pin.offsetHeight);
      return top + distance * (.09 + index * .82 / Math.max(1, count - 1));
    }
    function choose(index) {
      cancelAnimationFrame(frame);
      const from = displayed, fromShifts = shifts, fromZoom = magnification, fromJourney = journey;
      const sole = from.findIndex(row => row.every(n => n > .9999));
      const direction = index >= fromJourney ? -1 : 1;
      const run = { index }; direct = run; position = index;
      setCurrent(index);
      // The sticky frame stays in place while its scroll anchor moves straight to the choice.
      if (table.classList.contains('scrub')) window.scrollTo({ top: anchor(index), behavior: 'instant' });
      function start() {
        if (direct !== run) return;
        const begun = performance.now();
        function tick(now) {
          if (direct !== run) return;
          const t = reduced.matches ? 1 : smooth((now - begun) / 385);
          const scale = reduced.matches ? 1 : 1 + (fromZoom - 1) * (1 - t) + .012 * Math.sin(Math.PI * t) ** 2;
          const positions = sole >= 0 && sole !== index
            ? offsets(sole, index, t, direction)
            : fromShifts.map(amount => amount * (1 - t));
          paint(t === 1 ? single(index) : over(from, index, t, direction), scale, fromJourney + (index - fromJourney) * t, positions);
          if (t < 1) frame = requestAnimationFrame(tick);
          else direct = null;
        }
        if (reduced.matches) tick(begun);
        else frame = requestAnimationFrame(tick);
      }
      layers[index].decoded.then(start);
    }
    for (const [i, dish] of dishes.entries()) {
      const image = i === 0 ? first : new Image();
      const node = document.createElement('span');
      node.className = 'dish-layer'; node.style.zIndex = String(i); node.hidden = i !== 0;
      stage.insertBefore(node, expand); node.append(image);
      image.alt = ''; image.decoding = 'async';
      if (i !== 0) { image.fetchPriority = 'low'; image.src = dish.photo; }
      const part = { node, image, mask: '', ready: image.complete && image.naturalWidth > 0 };
      part.decoded = image.decode().then(() => { part.ready = true; }, () => {
        part.ready = image.complete && image.naturalWidth > 0;
      });
      layers.push(part);
      const button = document.createElement('button'), name = document.createElement('span'), price = document.createElement('span');
      button.type = 'button'; button.className = 'dish-choice';
      name.className = 'dish-text'; name.textContent = dish.name;
      price.className = 'dish-detail'; price.textContent = dish.price;
      button.append(name, price); choices.append(button); buttons.push(button);
      button.addEventListener('click', () => choose(i));
    }
    setCurrent(0); stage.classList.add('dish-gallery'); table.classList.add('has-gallery');
    layers.forEach(part => part.decoded.then(() => { if (!direct) scrub(position); }));
    stage.addEventListener('click', () => {
      const dish = dishes[selected], image = dialog.querySelector('img');
      image.src = dish.photo; image.alt = dish.name;
      dialog.querySelector('h2').textContent = dish.name;
      dialog.querySelector('.photo-price').textContent = dish.price;
      dialog.showModal(); dialog.querySelector('button').focus({ preventScroll: true });
    });
    dialog.querySelector('button').addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => stage.focus({ preventScroll: true }));
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const box = dialog.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
    });
    reduced.addEventListener('change', () => {
      cancelAnimationFrame(frame); direct = null;
      if (!table.classList.contains('scrub')) position = Math.max(0, selected);
      scrub(position);
    });
    return { update };
  }
  window.AKDishGallery = { mount };
})();
