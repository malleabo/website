/** Lets people put the items of a list in another order. For browsers, with or without a framework. */
/**
 * Items are the elements with `data-drag="<id>"` that share a parent, in a column or a row. People drag them with
 * a mouse, press and hold on a touch screen, or press Alt and an arrow key. While one is dragged it has
 * `data-dragging`. `root` can be any element around the list that stays when the list is drawn again.
 *
 * `onMove` gets the item and the one it now goes after, or "start". Draw the new order there: nothing in the page
 * is moved for you. Returns a function that switches it all off.
 */
export function dragList(root, onMove) {
    const off = new AbortController(), { signal } = off;
    const itemOf = (target) => (target instanceof Element ? target.closest("[data-drag]") : null);
    const listOf = (item) => [...item.parentElement.children].filter((e) => e instanceof HTMLElement && e.dataset.drag !== undefined);
    const settled = async (result) => { try {
        await result;
    }
    catch { /* the app reports it; the old order comes back */ } };
    let dragging = false, stop;
    root.addEventListener("pointerdown", (start) => {
        const item = itemOf(start.target);
        if (!item || start.button || !start.isPrimary || stop)
            return;
        const items = listOf(item), from = items.indexOf(item), touch = start.pointerType === "touch", others = items.filter((e) => e !== item);
        if (!others.length)
            return;
        let to = from, down = true, middle = [], step = 0;
        const begin = () => {
            const boxes = items.map((e) => e.getBoundingClientRect());
            down = Math.abs(boxes[1].top - boxes[0].top) >= Math.abs(boxes[1].left - boxes[0].left);
            const at = boxes.map((b) => (down ? b.top : b.left));
            middle = boxes.map((b, i) => at[i] + (down ? b.height : b.width) / 2);
            step = from + 1 < at.length ? at[from + 1] - at[from] : at[from] - at[from - 1];
            dragging = true;
            item.dataset.dragging = "";
            item.style.position = "relative";
            item.style.zIndex = "1";
            root.style.userSelect = "none";
            if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
                for (const e of others)
                    e.style.transition = "transform .15s";
        };
        const slide = (e, by) => { e.style.transform = by ? (down ? `translateY(${by}px)` : `translateX(${by}px)`) : ""; };
        const clear = () => {
            for (const e of items)
                for (const p of ["transform", "transition", "position", "z-index"])
                    e.style.removeProperty(p);
            delete item.dataset.dragging;
        };
        const hold = touch ? setTimeout(begin, 300) : undefined, live = new AbortController(), on = { signal: live.signal };
        stop = (drop) => {
            clearTimeout(hold);
            live.abort();
            stop = undefined;
            if (!dragging)
                return;
            dragging = false;
            root.style.userSelect = "";
            // Letting go also counts as a click, which would open the page.
            const swallow = (e) => { e.preventDefault(); e.stopPropagation(); };
            root.addEventListener("click", swallow, { capture: true, once: true });
            setTimeout(() => root.removeEventListener("click", swallow, true), 50);
            if (!drop || to === from)
                return clear();
            // Stay in place until the list is drawn again, so it doesn't jump back while the change is saved.
            const redrawn = new MutationObserver(done), parent = item.parentElement;
            redrawn.observe(parent, { childList: true });
            function done() { redrawn.disconnect(); clear(); }
            void settled(onMove(item.dataset.drag, to ? others[to - 1].dataset.drag : "start")).then(() => setTimeout(done, 50));
        };
        addEventListener("pointermove", (e) => {
            if (e.pointerId !== start.pointerId)
                return;
            const dx = e.clientX - start.clientX, dy = e.clientY - start.clientY;
            if (!dragging) {
                if (Math.hypot(dx, dy) < 6)
                    return;
                if (touch)
                    return stop?.(false); // they are scrolling
                begin();
            }
            const by = down ? dy : dx;
            to = middle.filter((m, i) => i !== from && m < middle[from] + by).length;
            slide(item, by);
            others.forEach((e, i) => slide(e, i >= from && i < to ? -step : i < from && i >= to ? step : 0));
        }, on);
        addEventListener("pointerup", (e) => { if (e.pointerId === start.pointerId)
            stop?.(true); }, on);
        addEventListener("pointercancel", (e) => { if (e.pointerId === start.pointerId)
            stop?.(false); }, on);
        addEventListener("keydown", (e) => { if (e.key === "Escape")
            stop?.(false); }, on);
    }, { signal });
    root.addEventListener("touchmove", (e) => { if (dragging)
        e.preventDefault(); }, { signal, passive: false }); // no scrolling meanwhile
    root.addEventListener("contextmenu", (e) => { if (stop)
        e.preventDefault(); }, { signal }); // press and hold
    root.addEventListener("dragstart", (e) => { if (itemOf(e.target))
        e.preventDefault(); }, { signal }); // the browser's own dragging of links
    root.addEventListener("keydown", (e) => {
        const item = itemOf(e.target), by = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[e.key];
        if (!item || !by || !e.altKey)
            return;
        const ids = listOf(item).map((x) => x.dataset.drag), id = item.dataset.drag, at = ids.indexOf(id), to = at + by;
        e.preventDefault();
        if (to < 0 || to >= ids.length)
            return;
        const after = by > 0 ? ids[to] : (ids[to - 1] ?? "start");
        // The list may be drawn again, so find it again to keep the focus on it.
        void settled(onMove(id, after)).then(() => setTimeout(() => [...root.querySelectorAll("[data-drag]")].find((x) => x.dataset.drag === id)?.querySelector("a, button")?.focus(), 50));
    }, { signal });
    return () => {
        stop?.(false);
        off.abort();
    };
}
