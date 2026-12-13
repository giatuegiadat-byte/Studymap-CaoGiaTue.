routerAdd("POST", "/api/studymap/store", (e) => {
    const COLLECTION = "study_documents";
    const SERVER_TIMESTAMP = "__studymapServerTimestamp";
    const MAX_OPERATIONS = 500;
    const PAGE_SIZE = 500;

    function validPath(path) {
        if (typeof path !== "string" || path.length > 900) {
            return false;
        }

        const segments = path.split("/");
        return segments.length >= 2
            && segments.length % 2 === 0
            && segments.every((segment) => /^[A-Za-z0-9_-]{1,200}$/.test(segment));
    }

    function findDocument(app, path) {
        const records = app.findRecordsByFilter(
            COLLECTION,
            "path = {:path}",
            "+path",
            1,
            0,
            { path }
        );
        return records.length ? records[0] : null;
    }

    function exportDocument(record) {
        if (!record) {
            return { exists: false, version: 0, data: null };
        }
        return {
            exists: true,
            version: record.getInt("version"),
            data: record.get("data") || {}
        };
    }

    function resolveTransforms(value, now) {
        if (Array.isArray(value)) {
            return value.map((item) => resolveTransforms(item, now));
        }
        if (!value || typeof value !== "object") {
            return value;
        }
        if (value[SERVER_TIMESTAMP] === true) {
            return now;
        }
        const result = {};
        for (const key of Object.keys(value)) {
            result[key] = resolveTransforms(value[key], now);
        }
        return result;
    }

    function validatePayload(body) {
        if (!body || typeof body !== "object" || Array.isArray(body)) {
            throw new BadRequestError("Invalid request body.");
        }
        if (body.operation === "read") {
            if (!validPath(body.path)) {
                throw new BadRequestError("Invalid document path.");
            }
            return;
        }
        if (body.operation === "query") {
            if (typeof body.collectionPath !== "string"
                || body.collectionPath.length > 900
                || body.collectionPath.split("/").length % 2 !== 1
                || !body.collectionPath.split("/").every((segment) => /^[A-Za-z0-9_-]{1,200}$/.test(segment))) {
                throw new BadRequestError("Invalid collection path.");
            }
            return;
        }
        if (body.operation !== "commit"
            || !Array.isArray(body.reads)
            || !Array.isArray(body.writes)
            || body.reads.length + body.writes.length > MAX_OPERATIONS) {
            throw new BadRequestError("Invalid transaction payload.");
        }
        for (const item of body.reads) {
            if (!validPath(item.path)
                || typeof item.exists !== "boolean"
                || !Number.isSafeInteger(item.version)
                || item.version < 0) {
                throw new BadRequestError("Invalid transaction read.");
            }
        }
        for (const item of body.writes) {
            if (!validPath(item.path)
                || !["set", "create", "delete"].includes(item.type)
                || (item.type !== "delete" && (!item.data || typeof item.data !== "object" || Array.isArray(item.data)))) {
                throw new BadRequestError("Invalid transaction write.");
            }
        }
    }

    function applyCommit(app, body) {
        app.runInTransaction((txApp) => {
            const currentRecords = new Map();
            for (const read of body.reads) {
                const current = findDocument(txApp, read.path);
                currentRecords.set(read.path, current);
                const state = exportDocument(current);
                if (state.exists !== read.exists || state.version !== read.version) {
                    throw new Error("STUDYMAP_CONFLICT");
                }
            }

            const now = new Date().toISOString();
            for (const write of body.writes) {
                let record = currentRecords.has(write.path)
                    ? currentRecords.get(write.path)
                    : findDocument(txApp, write.path);

                if (write.type === "delete") {
                    if (record) {
                        txApp.delete(record);
                        currentRecords.set(write.path, null);
                    }
                    continue;
                }
                if (write.type === "create" && record) {
                    throw new Error("STUDYMAP_CONFLICT");
                }

                const data = resolveTransforms(write.data, now);
                if (write.type === "set" && write.merge && record) {
                    record.unmarshalJSONField("data", new DynamicModel(
                        Object.assign({}, record.get("data") || {}, data)
                    ));
                } else if (record) {
                    record.unmarshalJSONField("data", new DynamicModel(data));
                } else {
                    record = new Record(txApp.findCollectionByNameOrId(COLLECTION));
                    record.set("path", write.path);
                    record.unmarshalJSONField("data", new DynamicModel(data));
                }
                record.set("version", (record.getInt("version") || 0) + 1);
                record.set("updated_at", now);
                txApp.save(record);
                currentRecords.set(write.path, record);
            }
        });
    }

    try {
        const body = e.requestInfo().body;
        validatePayload(body);

        if (body.operation === "read") {
            return e.json(200, exportDocument(findDocument($app, body.path)));
        }

        if (body.operation === "query") {
            const prefix = body.collectionPath + "/";
            const items = [];
            let offset = 0;
            while (true) {
                const page = $app.findRecordsByFilter(
                    COLLECTION,
                    "path ~ {:prefix}",
                    "+path",
                    PAGE_SIZE,
                    offset,
                    { prefix: body.collectionPath }
                );
                for (const record of page) {
                    const path = record.getString("path");
                    const childId = path.startsWith(prefix) ? path.slice(prefix.length) : "";
                    if (!childId || childId.includes("/")) {
                        continue;
                    }
                    items.push({
                        path,
                        ...exportDocument(record)
                    });
                }
                if (page.length < PAGE_SIZE || items.length >= 10000) {
                    break;
                }
                offset += PAGE_SIZE;
            }
            return e.json(200, { items });
        }

        applyCommit($app, body);
        return e.json(200, { committed: true });
    } catch (error) {
        if (String(error).includes("STUDYMAP_CONFLICT")) {
            return e.json(409, { error: "Transaction conflict; retry the operation." });
        }
        console.error("StudyMap PocketBase store request failed:", error);
        return e.json(500, {
            error: "StudyMap PocketBase store request failed.",
            details: String(error)
        });
    }
}, $apis.requireSuperuserAuth(), $apis.bodyLimit(1_000_000));
