/** Malleabo core: a base UI plus replayable deltas. No framework, and no I/O outside `browserStore`. */
export const emptyTree = () => ({ density: "comfortable", nodes: [] });
export function defineCatalog(catalog) {
    for (const [name, def] of Object.entries(catalog.widgets)) {
        if (!def.sizes.length)
            throw new Error(`${name} needs at least one size`);
        for (const [prop, value] of Object.entries(def.defaults))
            checkProp(def, prop, value);
        for (const [prop, meanings] of Object.entries(def.meanings ?? {})) {
            const spec = own(def.props, prop), odd = Object.keys(meanings).find((v) => !Array.isArray(spec) || !spec.map(String).includes(v));
            if (odd)
                throw new Error(`${name}: a meaning for "${odd}", which isn't a value of ${prop}`);
        }
    }
    for (const [name, { values }] of Object.entries(catalog.settings ?? {}))
        if (!values.length)
            throw new Error(`setting ${name} needs at least one value`);
    if (catalog.pages && catalog.base)
        throw new Error("with pages, give each page its own base");
    for (const id of Object.keys(catalog.pages ?? {}))
        if (!ID.test(id))
            throw new Error(`page "${id}" must be short kebab-case`);
    if (catalog.pages && !Object.keys(catalog.pages).length)
        throw new Error("pages needs at least one page");
    for (const node of catalog.frame ?? [])
        if (!own(catalog.widgets, node.type)?.sides)
            throw new Error(`frame widget "${node.id}": ${node.type} has no sides`);
    for (const [where, base] of catalog.pages ? Object.entries(catalog.pages).map(([id, p]) => [`page "${id}", `, p.base]) : [["", catalog.base]]) {
        const tree = emptyTree();
        for (const node of [...(catalog.frame ?? []), ...(base?.nodes ?? [])]) {
            try {
                apply(tree, { op: "insert", ...node }, catalog);
            }
            catch (e) {
                throw new Error(`${where}base widget "${node.id}": ${e.message}`);
            }
        }
    }
    return catalog;
}
const ID = /^[a-z][a-z0-9-]{0,30}$/;
/** The catalog as seen from one page. Without `page`, that is the first one this user may have. */
export function openPage(catalog, page) {
    if (!catalog.pages) {
        if (page !== undefined)
            throw new Error("this app has no pages");
        return catalog;
    }
    const id = page ?? Object.keys(catalog.pages)[0], def = id === undefined ? undefined : own(catalog.pages, id);
    if (id !== undefined && !def)
        throw new Error(`page "${id}" is not in version ${catalog.version} of the catalog`);
    const { page: _, base: __, ...rest } = catalog, view = { ...rest, ...(id !== undefined && { page: id }), ...(def?.base && { base: def.base }) };
    const full = whole.get(catalog);
    if (full) {
        const { page: _, base: __, ...rest } = full, base = id === undefined ? undefined : own(full.pages, id)?.base;
        whole.set(view, { ...rest, ...(id !== undefined && { page: id }), ...(base && { base }) });
    }
    return view;
}
const opened = (catalog) => (catalog.pages && catalog.page === undefined ? openPage(catalog) : catalog);
/** The pages of a catalog, with the state of their pills. */
export function listPages(catalog, tree) {
    return Object.entries(catalog.pages ?? {}).map(([id, p]) => {
        const words = id.replaceAll("-", " ");
        return { id, name: p.name ?? words[0].toUpperCase() + words.slice(1), ...(p.about && { about: p.about }), malleable: p.malleable !== false, pinned: !!tree.pills?.includes(id), movable: p.pill !== false && p.pill !== "always" };
    });
}
/** Whether an op changes the page itself. Settings, pills and side widgets belong to the app as a whole. */
export function changesPage(catalog, tree, op) {
    if (op.op === "setting" || op.op === "pin" || op.op === "unpin")
        return false;
    if (op.op === "insert")
        return !own(catalog.widgets, op.type)?.sides;
    return op.op === "density" || !tree.nodes.find((n) => n.id === op.id)?.side;
}
const locked = (catalog) => catalog.page !== undefined && own(catalog.pages, catalog.page)?.malleable === false;
/** The unrestricted catalog behind one made by `restrict`. Kept out of the object so it can't end up in a prompt. */
const whole = new WeakMap();
/** The part of a prop's rule that a limit leaves, or null if nothing is left. */
function overlap(spec, limit) {
    if (typeof limit !== "object" || !limit)
        return null; // a manifest is outside data, so it may hold anything
    if (Array.isArray(spec) && Array.isArray(limit)) {
        const left = spec.filter((v) => limit.includes(v));
        return left.length ? left : null;
    }
    if ("min" in spec && "min" in limit) {
        const left = { min: Math.max(spec.min, limit.min), max: Math.min(spec.max, limit.max) };
        return left.min <= left.max ? left : null;
    }
    return null;
}
/**
 * The catalog as one user may use it: fewer widgets, fewer values, and a base screen without the rest.
 * Use the result everywhere in place of the catalog, including in prompts. When in doubt it leaves a widget out.
 */
export function restrict(catalog, grants) {
    const widgets = {};
    for (const [name, def] of Object.entries(catalog.widgets)) {
        const grant = own(grants, name);
        if (!grant)
            continue;
        const props = { ...def.props }, defaults = { ...def.defaults }, meanings = { ...def.meanings };
        const fits = grant === true || Object.entries(grant).every(([prop, limit]) => {
            const spec = own(def.props, prop);
            if (spec && limit === true)
                return true;
            const left = spec && overlap(spec, limit);
            if (!left)
                return false;
            props[prop] = left;
            if (meanings[prop] && Array.isArray(left))
                meanings[prop] = Object.fromEntries(Object.entries(meanings[prop]).filter(([v]) => left.map(String).includes(v)));
            if (!allowed(left, defaults[prop]))
                defaults[prop] = "min" in left ? left.min : left[0];
            return true;
        });
        if (fits)
            widgets[name] = { ...def, props, defaults, ...(def.meanings && { meanings }) };
    }
    const full = whole.get(catalog) ?? catalog, mine = { ...catalog, widgets };
    whole.set(mine, full);
    const seen = (base) => ({ ...base, nodes: base.nodes.filter((n) => visible(mine, n)) });
    if (full.base)
        mine.base = seen(full.base);
    if (full.frame)
        mine.frame = full.frame.filter((n) => visible(mine, n));
    if (!catalog.pages)
        return mine;
    mine.pages = Object.fromEntries(Object.entries(catalog.pages).filter(([id]) => own(grants, `page:${id}`) === true).map(([id, p]) => [id, { ...p, ...(p.base && { base: seen(p.base) }) }]));
    return openPage(mine, catalog.page !== undefined && own(mine.pages, catalog.page) ? catalog.page : undefined);
}
/** Whether a restricted catalog leaves a widget on the screen. */
function visible(mine, node) {
    const def = own(mine.widgets, node.type), before = whole.get(mine)?.widgets[node.type];
    return !!def && Object.entries(def.props).every(([prop, spec]) => spec === before?.props[prop] || allowed(spec, node.props[prop]));
}
/**
 * Turns one server-side rule into the browser's manifest and a check for data endpoints. Widgets the
 * rule doesn't mention are not allowed. A name or value that isn't in the catalog throws, because a
 * misspelled limit would otherwise limit nothing.
 */
export function defineAccess(catalog, rule) {
    const manifest = (user) => {
        const grants = {};
        for (const [name, given] of Object.entries(rule(user))) {
            if (name.startsWith("page:")) {
                if (!own(catalog.pages, name.slice(5)))
                    throw new Error(`access rule: no page "${name.slice(5)}" in the catalog`);
                if (typeof given !== "boolean")
                    throw new Error(`access rule: ${name} must be true or false`);
                if (given)
                    grants[name] = true;
                continue;
            }
            const def = own(catalog.widgets, name);
            if (!def)
                throw new Error(`access rule: no widget "${name}" in the catalog`);
            if (!given)
                continue;
            const limits = {};
            for (const [prop, limit] of Object.entries(given === true ? {} : given)) {
                const spec = own(def.props, prop);
                if (!spec)
                    throw new Error(`access rule: ${name} has no prop "${prop}"`);
                if (limit === true)
                    continue;
                const edges = "min" in limit ? [limit.min, limit.max] : limit, odd = "maxLength" in spec ? "a limit on free text" : edges.find((v) => !allowed(spec, v));
                if (odd !== undefined)
                    throw new Error(`access rule: ${name}.${prop} can't be ${odd}`);
                limits[prop] = limit;
            }
            grants[name] = Object.keys(limits).length ? limits : true;
        }
        return grants;
    };
    return {
        manifest,
        allows(user, widget, props = {}) {
            if (widget.startsWith("page:"))
                return own(manifest(user), widget) === true;
            const grants = manifest(user), def = own(restrict(catalog, grants).widgets, widget), grant = own(grants, widget);
            if (!def || !grant)
                return false;
            // A limited prop has to be named, so forgetting to pass it can't open the door.
            if (grant !== true && Object.keys(grant).some((prop) => !Object.hasOwn(props, prop)))
                return false;
            return Object.entries(props).every(([prop, value]) => allowed(own(def.props, prop), value));
        },
    };
}
function own(record, key) {
    return record && Object.hasOwn(record, key) ? record[key] : undefined;
}
function widget(catalog, type) {
    const def = own(catalog.widgets, type);
    if (!def)
        throw new Error(`widget "${type}" is not in version ${catalog.version} of the catalog`);
    return def;
}
function checkProp(def, prop, value) {
    const spec = own(def.props, prop) ?? (prop === "title" ? { maxLength: 60 } : undefined); // a widget's own "title" comes first
    if (!spec)
        throw new Error(`no prop "${prop}"`);
    if (Array.isArray(spec)) {
        if (!spec.includes(value))
            throw new Error(`${prop} must be ${spec.join(" | ")}`);
    }
    else if ("maxLength" in spec) {
        if (typeof value !== "string" || value.length > spec.maxLength)
            throw new Error(`${prop} must be text of at most ${spec.maxLength} characters`);
    }
    else if ("min" in spec) {
        if (!Number.isInteger(value) || value < spec.min || value > spec.max)
            throw new Error(`${prop} must be a whole number from ${spec.min} to ${spec.max}`);
    }
}
function allowed(spec, value) {
    if (!spec)
        return false;
    try {
        checkProp({ about: "", sizes: [], props: { value: spec }, defaults: {} }, "value", value);
        return true;
    }
    catch {
        return false;
    }
}
function place(tree, node, after) {
    let at = tree.nodes.length;
    if (after === "start")
        at = 0;
    else if (after) {
        at = tree.nodes.findIndex((n) => n.id === after) + 1;
        if (!at)
            throw new Error(`no widget "${after}" to go after`);
    }
    tree.nodes.splice(at, 0, node);
}
/** Applies one op in place, or throws and leaves the tree as it was. */
function apply(tree, op, catalog) {
    if (op.op === "density") {
        if (op.value !== "comfortable" && op.value !== "compact")
            throw new Error("density must be comfortable | compact");
        tree.density = op.value;
        return;
    }
    if (op.op === "setting") {
        const setting = own(catalog.settings, op.name);
        if (!setting)
            throw new Error(`no setting "${op.name}"`);
        if (!setting.values.includes(op.value))
            throw new Error(`${op.name} must be ${setting.values.join(" | ")}`);
        tree.settings = { ...tree.settings, [op.name]: op.value };
        return;
    }
    if (op.op === "pin" || op.op === "unpin") {
        const page = own(catalog.pages, op.page), pills = tree.pills ?? [], at = pills.indexOf(op.page);
        if (!page)
            throw new Error(`page "${op.page}" is not in version ${catalog.version} of the catalog`);
        if (page.pill === false)
            throw new Error(`page "${op.page}" has no pill`);
        if (op.op === "unpin") {
            if (page.pill === "always")
                throw new Error(`the pill of page "${op.page}" stays`);
            if (at < 0)
                throw new Error(`page "${op.page}" has no pill to remove`);
            tree.pills = pills.filter((p) => p !== op.page);
            return;
        }
        const rest = pills.filter((p) => p !== op.page), to = op.after === undefined ? rest.length : op.after === "start" ? 0 : rest.indexOf(op.after) + 1;
        if (!to && op.after !== undefined && op.after !== "start")
            throw new Error(`no pill "${op.after}" to go after`);
        tree.pills = rest.toSpliced(to, 0, op.page);
        return;
    }
    if (op.op === "insert") {
        const def = widget(catalog, op.type);
        if (!ID.test(op.id ?? "") || op.id === "start")
            throw new Error("id must be short kebab-case, and not \"start\"");
        if (tree.nodes.some((n) => n.id === op.id))
            throw new Error(`id "${op.id}" is taken`);
        for (const [prop, value] of Object.entries(op.props ?? {}))
            checkProp(def, prop, value);
        const max = catalog.maxWidgets ?? 40;
        if (tree.nodes.length >= max)
            throw new Error(`a screen holds at most ${max} widgets`);
        const size = op.size ?? def.sizes[0];
        if (!def.sizes.includes(size))
            throw new Error(`${op.type} sizes: ${def.sizes.join(", ")}`);
        const side = op.side ?? def.sides?.[0];
        if (side && !def.sides?.includes(side))
            throw new Error(def.sides ? `${op.type} sides: ${def.sides.join(", ")}` : `${op.type} is not a side widget`);
        // A side widget isn't among those on the page, so it has nothing to go after.
        place(tree, { id: op.id, type: op.type, size, ...(side && { side }), props: { ...def.defaults, ...op.props } }, side ? undefined : op.after);
        return;
    }
    const at = tree.nodes.findIndex((n) => n.id === op.id);
    const node = tree.nodes[at];
    if (!node)
        throw new Error(`no widget "${op.id}"`);
    if (op.op === "remove")
        tree.nodes.splice(at, 1);
    else if (op.op === "move") {
        if (op.after && op.after !== "start" && (op.after === op.id || !tree.nodes.some((n) => n.id === op.after)))
            throw new Error(`cannot move after "${op.after}"`);
        tree.nodes.splice(at, 1);
        place(tree, node, op.after);
    }
    else if (op.op === "set") {
        const def = widget(catalog, node.type);
        checkProp(def, op.prop, op.value);
        node.props[op.prop] = op.value;
    }
    else if (op.op === "resize") {
        const def = widget(catalog, node.type);
        if (!def.sizes.includes(op.size))
            throw new Error(`${node.type} sizes: ${def.sizes.join(", ")}`);
        node.size = op.size;
    }
    else if (op.op === "dock") {
        const { sides } = widget(catalog, node.type);
        if (!sides?.includes(op.side))
            throw new Error(sides ? `${node.type} sides: ${sides.join(", ")}` : `${node.type} is not a side widget`);
        node.side = op.side;
    }
    else
        throw new Error(`unknown op "${op.op}"`);
}
/** Rewrites an op written for version `base` so it fits the current catalog. */
function migrate(op, base, tree, catalog) {
    if (op.op !== "insert" && op.op !== "set" && op.op !== "pin" && op.op !== "unpin")
        return op;
    const steps = (catalog.migrations ?? [])
        .filter((m) => m.to > base && m.to <= catalog.version)
        .sort((a, b) => a.to - b.to);
    if (!steps.length)
        return op;
    if (op.op === "pin" || op.op === "unpin") {
        const now = (page) => steps.reduce((p, step) => own(step.renamePage, p) ?? p, page);
        return { ...op, page: now(op.page), ...(op.op === "pin" && op.after !== undefined && { after: now(op.after) }) };
    }
    if (op.op === "insert") {
        let { type, props = {} } = op;
        for (const step of steps) {
            const names = own(step.renameProp, type);
            props = Object.fromEntries(Object.entries(props).map(([k, v]) => [own(names, k) ?? k, v]));
            type = own(step.renameWidget, type) ?? type;
        }
        return { ...op, type, props };
    }
    // A "set" names only the node, so walk its type back to what it was called at `base`.
    let type = tree.nodes.find((n) => n.id === op.id)?.type ?? "";
    for (const step of [...steps].reverse())
        type = Object.entries(step.renameWidget ?? {}).find(([, now]) => now === type)?.[0] ?? type;
    let prop = op.prop;
    for (const step of steps) {
        prop = own(own(step.renameProp, type), prop) ?? prop;
        type = own(step.renameWidget, type) ?? type;
    }
    return { ...op, prop };
}
/**
 * Replays deltas over the base UI. An op that no longer fits is reported, never
 * silently dropped, and the rest still apply. For layers, pass them in order:
 * resolve(catalog, [...org, ...user, ...device]).
 *
 * With a catalog from `restrict`, widgets the user may not have are left out at the end, so the rest
 * keep their places. The user's own ones are reported, and return if access does.
 *
 * With pages, this is the page the catalog is opened on: `resolve(openPage(catalog, "orders"), deltas)`.
 */
export function resolve(catalog, deltas, base) {
    catalog = opened(catalog);
    const { tree, conflicts, added } = replay(catalog, deltas, base);
    if (whole.has(catalog) && tree.pills)
        tree.pills = tree.pills.filter((p) => own(catalog.pages, p));
    if (whole.has(catalog))
        tree.nodes = tree.nodes.filter((n) => {
            if (visible(catalog, n))
                return true;
            const by = added.get(n.id);
            if (by)
                conflicts.push({ ...by, message: `widget "${n.type}" isn't available to you` });
            return false;
        });
    return { tree, conflicts };
}
/** Replays deltas on the unrestricted catalog, and remembers which op added each widget. */
function replay(mine, deltas, base) {
    const catalog = whole.get(mine) ?? mine, tree = structuredClone(base ?? catalog.base ?? emptyTree());
    if (!base && catalog.frame)
        tree.nodes.unshift(...structuredClone([...catalog.frame]));
    if (catalog.pages)
        tree.pills ??= Object.keys(catalog.pages).filter((id) => { const { pill = true } = catalog.pages[id]; return pill === true || pill === "always"; });
    if (catalog.settings)
        tree.settings = { ...Object.fromEntries(Object.entries(catalog.settings).map(([name, s]) => [name, s.values[0]])), ...tree.settings };
    const conflicts = [], added = new Map();
    for (const delta of deltas) {
        if (delta.off)
            continue;
        // Edits from before the app had pages belong to the first one.
        const page = catalog.pages && (delta.page === undefined ? Object.keys(catalog.pages)[0] : renamedPage(delta.page, delta.base, catalog));
        delta.ops.forEach((saved, i) => {
            try {
                let op = migrate(saved, delta.base, tree, catalog);
                if (page !== undefined && changesPage(catalog, tree, op)) {
                    if (!own(catalog.pages, page))
                        throw new Error(`page "${page}" is not in version ${catalog.version} of the catalog`);
                    if (page !== catalog.page)
                        return; // made on another page
                    if (locked(catalog))
                        throw new Error("this page can't be changed");
                }
                // Values the user left out were filled in from their own defaults, which may differ from the app's.
                if (op.op === "insert" && mine !== catalog)
                    op = { ...op, props: { ...own(mine.widgets, op.type)?.defaults, ...op.props } };
                apply(tree, op, catalog);
                if (op.op === "insert")
                    added.set(op.id, { delta: delta.id, op: i });
            }
            catch (e) {
                conflicts.push({ delta: delta.id, op: i, message: e.message });
            }
        });
    }
    return { tree, conflicts, added };
}
const renamedPage = (page, base, catalog) => (catalog.migrations ?? []).filter((m) => m.to > base && m.to <= catalog.version).sort((a, b) => a.to - b.to).reduce((p, m) => own(m.renamePage, p) ?? p, page);
/** Validates new ops against the current UI, all or nothing. Run this on the server too. */
export function propose(catalog, deltas, ops, base) {
    if (!Array.isArray(ops) || !ops.length)
        throw new Error("ops must be a non-empty array");
    catalog = opened(catalog);
    const { tree } = replay(catalog, deltas, base), hides = (n) => whole.has(catalog) && !visible(catalog, n);
    ops.forEach((op, i) => {
        try {
            const named = ["id" in op && op.op !== "insert" ? op.id : undefined, op.op === "insert" || op.op === "move" ? op.after : undefined];
            const secret = tree.nodes.find((n) => named.includes(n.id) && hides(n));
            if (secret)
                throw new Error(`no widget "${secret.id}"`);
            if (op.op === "pin" && op.after !== undefined && op.after !== "start" && !own(catalog.pages, op.after))
                throw new Error(`no pill "${op.after}" to go after`);
            if (locked(catalog) && changesPage(catalog, tree, op))
                throw new Error("this page can't be changed");
            apply(tree, op, catalog);
        }
        catch (e) {
            throw new Error(`op ${i}: ${e.message}. Nothing was applied.`);
        }
    });
    tree.nodes = tree.nodes.filter((n) => !hides(n));
    if (tree.pills)
        tree.pills = tree.pills.filter((p) => own(catalog.pages, p));
    return tree;
}
/** What no longer fits, on any page. */
function allConflicts(catalog, deltas) {
    const found = new Map();
    for (const page of catalog.pages ? Object.keys(catalog.pages) : [undefined])
        for (const c of resolve(openPage(catalog, page), deltas).conflicts)
            found.set(`${c.delta}/${c.op}`, c);
    return [...found.values()];
}
/** Replays every user's deltas on the next catalog and lists edits that work today but would break. */
export function checkRelease(current, next, users) {
    const report = { users: 0, broken: [] };
    for (const { user, deltas } of users) {
        report.users++;
        const known = new Set(allConflicts(current, deltas).map((c) => `${c.delta}/${c.op}`));
        const conflicts = allConflicts(next, deltas).filter((c) => !known.has(`${c.delta}/${c.op}`));
        if (conflicts.length)
            report.broken.push({ user, conflicts });
    }
    return report;
}
export class StaleError extends Error {
    constructor() {
        super("Another device saved a change first. Reload and try again.");
    }
}
/**
 * Keeps deltas in this browser, with no server. They don't follow the user to another device, and
 * clearing site data removes them. Pass `sessionStorage` to forget them when the tab closes.
 */
export function browserStore(storage) {
    const box = () => storage ?? localStorage; // looked up on use, so this can be created during server rendering
    const name = (key) => `malleabo:${JSON.stringify([key.app, key.user])}`;
    const read = (key) => JSON.parse(box().getItem(name(key)) ?? "[]");
    const write = (key, deltas) => box().setItem(name(key), JSON.stringify(deltas));
    return {
        list: async (key) => read(key),
        append: async (key, delta, seen) => {
            const deltas = read(key);
            if ((deltas.at(-1)?.id ?? null) !== seen)
                throw new StaleError();
            write(key, [...deltas, delta]);
        },
        setOff: async (key, id, off) => write(key, read(key).map((d) => (d.id === id ? { ...d, off } : d))),
        undo: async (key) => write(key, read(key).slice(0, -1)),
    };
}
/** Keeps deltas until the page or process ends. For tests and previews. */
export function memoryStore() {
    const rows = new Map();
    return browserStore({ getItem: (k) => rows.get(k) ?? null, setItem: (k, v) => void rows.set(k, v) });
}
