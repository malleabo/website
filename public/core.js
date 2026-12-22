/** Malleabo core: a base UI plus replayable deltas. No framework, and no I/O outside `browserStore`. */
export const emptyTree = () => ({ density: "comfortable", nodes: [] });
export function defineCatalog(catalog) {
    for (const [name, def] of Object.entries(catalog.widgets)) {
        if (!def.sizes.length)
            throw new Error(`${name} needs at least one size`);
        for (const [prop, value] of Object.entries(def.defaults))
            checkProp(def, prop, value);
    }
    if (catalog.base) {
        const tree = emptyTree();
        for (const node of catalog.base.nodes) {
            try {
                apply(tree, { op: "insert", ...node }, catalog);
            }
            catch (e) {
                throw new Error(`base widget "${node.id}": ${e.message}`);
            }
        }
    }
    return catalog;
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
    const spec = prop === "title" ? { maxLength: 60 } : own(def.props, prop);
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
    if (op.op === "insert") {
        const def = widget(catalog, op.type);
        if (!/^[a-z][a-z0-9-]{0,30}$/.test(op.id ?? "") || op.id === "start")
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
        place(tree, { id: op.id, type: op.type, size, props: { ...def.defaults, ...op.props } }, op.after);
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
        if (op.prop === "size") {
            if (!def.sizes.includes(op.value))
                throw new Error(`${node.type} sizes: ${def.sizes.join(", ")}`);
            node.size = op.value;
        }
        else {
            checkProp(def, op.prop, op.value);
            node.props[op.prop] = op.value;
        }
    }
    else
        throw new Error(`unknown op "${op.op}"`);
}
/** Rewrites an op written for version `base` so it fits the current catalog. */
function migrate(op, base, tree, catalog) {
    if (op.op !== "insert" && op.op !== "set")
        return op;
    const steps = (catalog.migrations ?? [])
        .filter((m) => m.to > base && m.to <= catalog.version)
        .sort((a, b) => a.to - b.to);
    if (!steps.length)
        return op;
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
 */
export function resolve(catalog, deltas, base = catalog.base ?? emptyTree()) {
    const tree = structuredClone(base);
    const conflicts = [];
    for (const delta of deltas) {
        if (delta.off)
            continue;
        delta.ops.forEach((op, i) => {
            try {
                apply(tree, migrate(op, delta.base, tree, catalog), catalog);
            }
            catch (e) {
                conflicts.push({ delta: delta.id, op: i, message: e.message });
            }
        });
    }
    return { tree, conflicts };
}
/** Validates new ops against the current UI, all or nothing. Run this on the server too. */
export function propose(catalog, deltas, ops, base) {
    if (!Array.isArray(ops) || !ops.length)
        throw new Error("ops must be a non-empty array");
    const { tree } = resolve(catalog, deltas, base);
    ops.forEach((op, i) => {
        try {
            apply(tree, op, catalog);
        }
        catch (e) {
            throw new Error(`op ${i}: ${e.message}. Nothing was applied.`);
        }
    });
    return tree;
}
/** Replays every user's deltas on the next catalog and lists edits that work today but would break. */
export function checkRelease(current, next, users) {
    const report = { users: 0, broken: [] };
    for (const { user, deltas } of users) {
        report.users++;
        const known = new Set(resolve(current, deltas).conflicts.map((c) => `${c.delta}/${c.op}`));
        const conflicts = resolve(next, deltas).conflicts.filter((c) => !known.has(`${c.delta}/${c.op}`));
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
