// Pan, zoom, fit, and fullscreen for the rendered mermaid diagrams. Mermaid draws
// on the client, so this watches the DOM and upgrades each `.mermaid` block that
// holds an svg. Self contained: it injects its own styles, so the site needs no
// extra css. Adapted from the diagram viewer in sagyakwa/vector-system.
(function () {
	"use strict";

	var MIN_SCALE = 0.2;
	var MAX_SCALE = 8;
	var ZOOM_STEP = 1.3;
	var PAD = 20;

	function clamp(v, lo, hi) {
		return Math.max(lo, Math.min(hi, v));
	}

	function sizeOf(svg) {
		var vb = svg.viewBox && svg.viewBox.baseVal;
		if (vb && vb.width > 0 && vb.height > 0) return { w: vb.width, h: vb.height };
		var r = svg.getBoundingClientRect();
		return { w: Math.max(r.width, 1), h: Math.max(r.height, 1) };
	}

	function viewportHeight(intrinsic) {
		var max = Math.round(window.innerHeight * 0.72);
		return clamp(intrinsic.h + PAD * 2, 220, max);
	}

	function injectStyles() {
		if (document.getElementById("m2m-diagram-zoom")) return;
		var style = document.createElement("style");
		style.id = "m2m-diagram-zoom";
		style.textContent = [
			".m2m-dz{position:relative;border:1px solid var(--hairline);border-radius:var(--radius);background:var(--die);overflow:hidden;margin:1.4rem 0}",
			".m2m-dz-view{position:relative;cursor:grab;touch-action:none;overflow:hidden}",
			".m2m-dz-view.dz-grab{cursor:grabbing}",
			".m2m-dz-canvas{transform-origin:0 0;will-change:transform}",
			".m2m-dz-canvas svg{max-width:none;display:block}",
			".m2m-dz-bar{position:absolute;top:8px;right:8px;display:flex;gap:2px;background:color-mix(in oklab,var(--die) 86%,transparent);border:1px solid var(--hairline);border-radius:999px;padding:3px;backdrop-filter:blur(4px)}",
			".m2m-dz-bar button{font-family:var(--font-data);font-size:12px;line-height:1;color:var(--steel);background:none;border:0;padding:5px 9px;border-radius:999px;cursor:pointer}",
			".m2m-dz-bar button:hover{color:var(--signal)}",
			".m2m-dz-bar .dz-readout{min-width:46px}",
			".m2m-dz-view:fullscreen{border-radius:0;background:var(--substrate)}",
		].join("");
		document.head.appendChild(style);
	}

	function build(host) {
		if (host.dataset.dz === "1") return;
		var svg = host.querySelector("svg");
		if (!svg) return;
		host.dataset.dz = "1";

		var intrinsic = sizeOf(svg);
		var wrap = document.createElement("div");
		wrap.className = "m2m-dz";
		var view = document.createElement("div");
		view.className = "m2m-dz-view";
		view.tabIndex = 0;
		view.setAttribute("role", "group");
		view.setAttribute("aria-label", "Diagram. Drag to pan, press F for fullscreen.");
		var canvas = document.createElement("div");
		canvas.className = "m2m-dz-canvas";

		svg.style.width = intrinsic.w + "px";
		svg.style.height = intrinsic.h + "px";
		canvas.appendChild(svg);

		var bar = document.createElement("div");
		bar.className = "m2m-dz-bar";
		bar.innerHTML =
			'<button type="button" data-a="out" aria-label="Zoom out">&minus;</button>' +
			'<button type="button" data-a="fit" class="dz-readout" aria-label="Fit to view">100%</button>' +
			'<button type="button" data-a="in" aria-label="Zoom in">+</button>' +
			'<button type="button" data-a="full" aria-label="Fullscreen">[]</button>';

		view.appendChild(canvas);
		view.appendChild(bar);
		wrap.appendChild(view);
		host.appendChild(wrap);
		view.style.height = viewportHeight(intrinsic) + "px";

		var st = { s: 1, x: 0, y: 0 };
		var readout = bar.querySelector(".dz-readout");

		function apply() {
			canvas.style.transform =
				"translate(" + st.x + "px," + st.y + "px) scale(" + st.s + ")";
			readout.textContent = Math.round(st.s * 100) + "%";
		}
		function vp() {
			return { w: view.clientWidth, h: view.clientHeight };
		}
		function fit() {
			var box = vp();
			var s = clamp(
				Math.min((box.w - PAD * 2) / intrinsic.w, (box.h - PAD * 2) / intrinsic.h),
				MIN_SCALE,
				MAX_SCALE
			);
			st.s = s;
			st.x = (box.w - intrinsic.w * s) / 2;
			st.y = (box.h - intrinsic.h * s) / 2;
			apply();
		}
		function zoomAt(px, py, factor) {
			var next = clamp(st.s * factor, MIN_SCALE, MAX_SCALE);
			if (next === st.s) return;
			var cx = (px - st.x) / st.s;
			var cy = (py - st.y) / st.s;
			st.s = next;
			st.x = px - cx * next;
			st.y = py - cy * next;
			apply();
		}
		function zoomCenter(factor) {
			var box = vp();
			zoomAt(box.w / 2, box.h / 2, factor);
		}
		function local(e) {
			var r = view.getBoundingClientRect();
			return { x: e.clientX - r.left, y: e.clientY - r.top };
		}

		var pointers = new Map();
		view.addEventListener("pointerdown", function (e) {
			if (e.target.closest(".m2m-dz-bar")) return;
			view.focus({ preventScroll: true });
			pointers.set(e.pointerId, local(e));
			view.classList.add("dz-grab");
			try {
				view.setPointerCapture(e.pointerId);
			} catch (err) {
				/* ignore */
			}
			e.preventDefault();
		});
		view.addEventListener("pointermove", function (e) {
			if (!pointers.has(e.pointerId)) return;
			var prev = pointers.get(e.pointerId);
			var cur = local(e);
			pointers.set(e.pointerId, cur);
			st.x += cur.x - prev.x;
			st.y += cur.y - prev.y;
			apply();
			e.preventDefault();
		});
		function endPointer(e) {
			if (!pointers.has(e.pointerId)) return;
			pointers.delete(e.pointerId);
			if (pointers.size === 0) view.classList.remove("dz-grab");
			try {
				view.releasePointerCapture(e.pointerId);
			} catch (err) {
				/* ignore */
			}
		}
		view.addEventListener("pointerup", endPointer);
		view.addEventListener("pointercancel", endPointer);
		view.addEventListener("lostpointercapture", endPointer);

		view.addEventListener(
			"wheel",
			function (e) {
				if (document.fullscreenElement !== view && !e.ctrlKey && !e.metaKey) return;
				e.preventDefault();
				var p = local(e);
				zoomAt(p.x, p.y, e.deltaY < 0 ? ZOOM_STEP : 1 / ZOOM_STEP);
			},
			{ passive: false }
		);
		view.addEventListener("dblclick", function (e) {
			if (e.target.closest(".m2m-dz-bar")) return;
			var p = local(e);
			zoomAt(p.x, p.y, st.s < 1 ? 2 : 0.5);
		});

		function toggleFull() {
			if (document.fullscreenElement === view) {
				document.exitFullscreen();
			} else if (view.requestFullscreen) {
				view.requestFullscreen().catch(function () {
					/* ignore */
				});
			}
		}

		bar.addEventListener("click", function (e) {
			var btn = e.target.closest("button");
			if (!btn) return;
			e.preventDefault();
			e.stopPropagation();
			var a = btn.getAttribute("data-a");
			if (a === "in") zoomCenter(ZOOM_STEP);
			else if (a === "out") zoomCenter(1 / ZOOM_STEP);
			else if (a === "fit") fit();
			else if (a === "full") toggleFull();
		});

		view.addEventListener("keydown", function (e) {
			var step = 40;
			switch (e.key) {
				case "+":
				case "=":
					zoomCenter(ZOOM_STEP);
					break;
				case "-":
				case "_":
					zoomCenter(1 / ZOOM_STEP);
					break;
				case "0":
					fit();
					break;
				case "f":
				case "F":
					toggleFull();
					break;
				case "ArrowLeft":
					st.x += step;
					apply();
					break;
				case "ArrowRight":
					st.x -= step;
					apply();
					break;
				case "ArrowUp":
					st.y += step;
					apply();
					break;
				case "ArrowDown":
					st.y -= step;
					apply();
					break;
				default:
					return;
			}
			e.preventDefault();
		});

		document.addEventListener("fullscreenchange", function () {
			requestAnimationFrame(fit);
		});
		window.addEventListener("resize", function () {
			view.style.height = viewportHeight(intrinsic) + "px";
			fit();
		});

		fit();
	}

	function scan() {
		injectStyles();
		var hosts = document.querySelectorAll(".mermaid");
		for (var i = 0; i < hosts.length; i++) build(hosts[i]);
	}

	function boot() {
		scan();
		new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true });
		window.addEventListener("mermaid:rendered", scan);
	}

	if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
	else boot();
})();
