(() => {
  const section = document.querySelector("#applications");
  const gallery = section.querySelector(".application-gallery");
  const selector = section.querySelector(".application-selector");
  const options = [...selector.querySelectorAll(".application-option")];
  const scenes = [...section.querySelectorAll(".application-scene")];
  const playback = section.querySelector(".application-playback");
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const sceneCount = options.length;
  const slideDuration = 650;
  const displayDuration = 3200;

  let active = 0;
  let moving = false;
  let visible = false;
  let paused = false;
  let played = false;
  let countdown;
  let gesture;
  let ignoreClickUntil = 0;

  const wrap = value => ((value % sceneCount) + sceneCount) % sceneCount;
  const slotAt = (index, position) => wrap(index - position + sceneCount / 2) - sceneCount / 2;

  function paint(position) {
    options.forEach((option, index) => {
      const slot = slotAt(index, position);
      const emphasis = Math.max(0, Math.cos(slot * Math.PI * .48));
      const curve = -22 * (1 - Math.cos(slot * .86));

      option.style.setProperty("--slot", slot);
      option.style.setProperty("--arc", curve + "px");
      option.style.setProperty("--emphasis", .83 + .17 * emphasis);
      option.style.setProperty("--strength", .38 + .62 * emphasis);
      option.style.setProperty("--label-strength", .78 + .22 * emphasis);
      scenes[index].style.setProperty("--scene-offset", slot * 100 + "%");
    });
  }

  function updateCurrent(index) {
    active = wrap(index);
    options.forEach((option, i) => {
      if (i === active) option.setAttribute("aria-current", "true");
      else option.removeAttribute("aria-current");
      option.tabIndex = i === active ? 0 : -1;
      scenes[i].setAttribute("aria-hidden", String(i !== active));
    });
  }

  function schedule() {
    clearTimeout(countdown);
    const keyboardFocus = selector.contains(document.activeElement) && document.activeElement.matches(":focus-visible");
    if (!visible || paused || motion.matches || keyboardFocus || moving || document.hidden) return;
    countdown = setTimeout(() => move(1), played ? displayDuration : 1400);
  }

  function move(delta, keepFocus = false) {
    if (!delta || moving) return;
    clearTimeout(countdown);
    const start = active;
    const destination = start + delta;

    function finish() {
      moving = false;
      played = true;
      paint(wrap(destination));
      updateCurrent(destination);
      if (keepFocus) options[active].focus({preventScroll:true});
      schedule();
    }

    if (motion.matches) {
      finish();
      return;
    }

    const startTime = performance.now();
    moving = true;
    function frame(now) {
      const t = Math.min(1, (now - startTime) / slideDuration);
      const progress = t * t * (3 - 2 * t);
      if (t < 1) {
        paint(start + delta * progress);
        requestAnimationFrame(frame);
      } else {
        finish();
      }
    }
    requestAnimationFrame(frame);
  }

  function syncPlayback() {
    const english = document.documentElement.lang === "en";
    playback.hidden = motion.matches;
    playback.setAttribute("aria-pressed", String(paused));
    playback.setAttribute("aria-label", english
      ? (paused ? "Resume autoplay" : "Pause autoplay")
      : (paused ? "继续自动播放" : "暂停自动播放"));
    schedule();
  }

  options.forEach((option, index) => {
    option.addEventListener("click", event => {
      if (performance.now() < ignoreClickUntil) return;
      move(slotAt(index, active), event.detail === 0);
    });
  });

  selector.addEventListener("keydown", event => {
    const direction = {ArrowLeft:-1, ArrowUp:-1, ArrowRight:1, ArrowDown:1}[event.key];
    if (!direction) return;
    event.preventDefault();
    move(direction, true);
  });

  gallery.addEventListener("pointerdown", event => {
    if (event.button !== 0) return;
    gesture = {id:event.pointerId, x:event.clientX, y:event.clientY};
  });

  window.addEventListener("pointerup", event => {
    if (event.pointerId !== gesture?.id) return;
    const dx = event.clientX - gesture.x;
    const dy = event.clientY - gesture.y;
    gesture = undefined;
    const travel = Math.abs(dx) > Math.abs(dy) ? dx : (event.pointerType === "touch" ? 0 : dy);
    if (Math.abs(travel) < 42) return;
    ignoreClickUntil = performance.now() + 200;
    move(travel < 0 ? 1 : -1);
  });

  window.addEventListener("pointercancel", () => { gesture = undefined; });
  selector.addEventListener("focusin", schedule);
  selector.addEventListener("focusout", () => queueMicrotask(schedule));
  playback.addEventListener("click", () => { paused = !paused; syncPlayback(); });
  motion.addEventListener("change", syncPlayback);
  document.addEventListener("visibilitychange", schedule);
  document.addEventListener("site-language-change", syncPlayback);

  paint(active);
  updateCurrent(active);
  gallery.dataset.ready = "";
  syncPlayback();

  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= .35;
    schedule();
  }, {threshold:.35});
  observer.observe(gallery);
})();
