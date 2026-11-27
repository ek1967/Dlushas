/*
  Page behaviour that has nothing to do with ordering:
  the hero videos, the gentle parallax, the floating "navigate" button
  and the open/closed status line.
*/
(function () {
  const doc = document;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches; // visitor asked for less motion
  const wide = matchMedia("(min-width: 760px)").matches;

  const stage = doc.getElementById("stage");
  const floatBtn = doc.getElementById("float");
  const visit = doc.getElementById("visit");
  const menuSection = doc.getElementById("menu");
  const windows = Array.from(stage.querySelectorAll(".win"));
  const heroVideos = [];
  let paused = false;
  let heroOff = false;
  let ticking = false;

  function play(video) {
    if (paused) return;
    const promise = video.play();
    if (promise) promise.catch(function () {}); // autoplay may be blocked; the still image stays
  }

  // Videos only load when motion is welcome. Phones get one video, desktops three.
  if (!calm) {
    stage.querySelectorAll("video").forEach(function (video) {
      if (!wide && video.hasAttribute("data-desk")) return;
      video.src = (!wide && video.dataset.mob) || video.dataset.src;
      heroVideos.push(video);
      play(video);
    });

    // The video further down the page loads only when it is about to be seen.
    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            const video = entry.target.querySelector("video");
            if (!video) return;
            if (entry.isIntersecting) {
              if (!video.getAttribute("src")) video.src = video.dataset.lazy;
              play(video);
            } else {
              video.pause();
            }
          });
        },
        { rootMargin: "40% 0px" }
      );
      doc.querySelectorAll(".hatch").forEach((section) => observer.observe(section));
    }
  }

  // Pause / play button for the hero videos.
  doc.getElementById("pause").addEventListener("click", function () {
    paused = !paused;
    doc.documentElement.classList.toggle("paused", paused);
    this.setAttribute("aria-label", paused ? "הפעלת הסרטונים" : "השהיית הסרטונים");
    heroVideos.forEach((video) => (paused ? video.pause() : play(video)));
  });

  // Runs at most once per frame while scrolling.
  function onScroll() {
    ticking = false;
    const y = scrollY;
    const h = innerHeight;

    // Once the hero is well out of view, hide it and stop its videos.
    const off = y > h * 1.15;
    if (off !== heroOff) {
      heroOff = off;
      stage.classList.toggle("off", off);
      heroVideos.forEach((video) => (off ? video.pause() : play(video)));
    }
    // Parallax: each hero window drifts at its own speed (desktop only).
    if (!off && wide && !calm) {
      windows.forEach(function (win) {
        const shift = Math.max(-h * 0.09, Math.min(h * 0.09, y * win.dataset.sp));
        win.style.transform = "translateY(" + shift.toFixed(1) + "px)";
      });
    }
    // Floating "navigate" button: after the hero, until the visit section,
    // but not while the menu is on screen (it would sit on top of the + buttons).
    const menuBox = menuSection.getBoundingClientRect();
    const inMenu = menuBox.top < h * 0.7 && menuBox.bottom > h * 0.5;
    floatBtn.classList.toggle("on", y > h * 0.8 && !inMenu && visit.getBoundingClientRect().top > h * 0.7);
  }
  addEventListener(
    "scroll",
    function () {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(onScroll);
      }
    },
    { passive: true }
  );
  onScroll();

  // Open / closed line, refreshed every minute.
  function showStatus() {
    const status = window.DLUSHAS_HOURS.status();
    doc.querySelectorAll("[data-status]").forEach(function (el) {
      el.textContent = status.text;
      el.classList.toggle("is-open", status.open);
    });
  }
  showStatus();
  setInterval(showStatus, 60 * 1000);
})();
