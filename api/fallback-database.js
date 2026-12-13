function shouldFallback(error) {
  if (error?.ambiguousWrite === true) return false;
  const status = Number(error?.status);
  const code = String(error?.code || "").toLowerCase();
  const transientCode = [
    "resource-exhausted",
    "unavailable",
    "deadline-exceeded",
    "network",
    "timeout",
    "8",
    "14"
  ].includes(code) || /econnreset|etimedout|eai_again|enotfound/.test(code);
  return status === 0
    || status === 408
    || status === 425
    || status === 429
    || status >= 500
    || status === 401
    || status === 403
    || status === 404
    || transientCode;
}

function isAmbiguousWrite(error) {
  if (error?.ambiguousWrite !== undefined) return error.ambiguousWrite;
  const status = Number(error?.status);
  const code = String(error?.code || "").toLowerCase();
  return status === 0 || status === 408
    || ["unavailable", "deadline-exceeded", "network", "timeout", "econnreset", "etimedout"].includes(code);
}

function isWriteMethod(property) {
  return property === "set" || property === "create" || property === "delete";
}

const SERVER_TIMESTAMP = "__studymapServerTimestamp";
const BUILDER_METHODS = new Set(["collection", "doc", "where", "orderBy", "limit", "startAfter"]);

function createFallbackDatabase(primary, fallback, transforms = {}, ...additionalFallbacks) {
  const backends = [primary, fallback, ...additionalFallbacks].filter(Boolean);
  const pairedValues = new WeakMap();

  function unwrap(value, sourceIndex) {
    const sources = value && typeof value === "object" ? pairedValues.get(value) : null;
    return sources ? sources[sourceIndex] : value;
  }

  function transformFallbackValue(value) {
    if (Array.isArray(value)) return value.map(transformFallbackValue);
    if (!value || typeof value !== "object") return value;
    if (value[SERVER_TIMESTAMP] === true) return transforms.serverTimestamp?.() ?? new Date();
    const prototype = Object.getPrototypeOf(value);
    if (prototype !== Object.prototype && prototype !== null) return value;
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, transformFallbackValue(item)]));
  }

  function mapArgs(property, args, sourceIndex) {
    return args.map((value, index) => {
      const unwrapped = unwrap(value, sourceIndex);
      if (sourceIndex === 1 && (property === "where" || property === "orderBy")
        && index === 0 && unwrapped === "__name__") {
        return transforms.documentId?.() ?? unwrapped;
      }
      if (sourceIndex === 1 && (property === "set" || property === "create") && index === 1) {
        return transformFallbackValue(unwrapped);
      }
      return unwrapped;
    });
  }

  function wrap(values) {
    const primaryValue = values[0];
    if (!primaryValue || (typeof primaryValue !== "object" && typeof primaryValue !== "function")) {
      return primaryValue;
    }

    const pair = {};
    const wrapped = new Proxy(pair, {
      get(target, property) {
        const primaryMember = values[0][property];
        if (typeof primaryMember !== "function") return primaryMember;

        if (property === "runTransaction") {
          return async (callback, ...options) => {
            for (let sourceIndex = 0; sourceIndex < values.length; sourceIndex += 1) {
              let callbackError;
              let transactionOperationError;
              let transactionWriteAttempted = false;
              try {
                return await values[sourceIndex].runTransaction(async (transaction) => {
                  try {
                    return await callback(wrapTransaction(
                      transaction,
                      sourceIndex,
                      (error) => { transactionOperationError = error; },
                      () => { transactionWriteAttempted = true; }
                    ));
                  } catch (error) {
                    callbackError = error;
                    throw error;
                  }
                }, ...options);
              } catch (error) {
                if (callbackError === error && transactionOperationError !== error) throw error;
                if (transactionWriteAttempted && transactionOperationError !== error && isAmbiguousWrite(error)) {
                  throw error;
                }
                if (sourceIndex === values.length - 1 || !shouldFallback(error)) throw error;
              }
            }
          };
        }

        if (BUILDER_METHODS.has(property)) {
          return (...args) => wrap(values.map((source, sourceIndex) =>
            source[property].apply(source, mapArgs(property, args, sourceIndex))));
        }

        return (...args) => (async () => {
          for (let sourceIndex = 0; sourceIndex < values.length; sourceIndex += 1) {
            const source = values[sourceIndex];
            try {
              return await source[property].apply(source, mapArgs(property, args, sourceIndex));
            } catch (error) {
              if (isWriteMethod(property) && isAmbiguousWrite(error)) throw error;
              if (sourceIndex === values.length - 1 || !shouldFallback(error)) throw error;
            }
          }
        })();
      }
    });
    pairedValues.set(wrapped, values);
    return wrapped;
  }

  function wrapTransaction(transaction, sourceIndex, onBackendError, onWriteAttempted) {
    return new Proxy(transaction, {
      get(target, property) {
        const member = target[property];
        if (typeof member !== "function") return member;
        return (...args) => {
          const mappedArgs = mapArgs(property, args, sourceIndex);
          if (isWriteMethod(property)) onWriteAttempted?.();
          try {
            const result = member.apply(target, mappedArgs);
            return result && typeof result.then === "function"
              ? result.catch((error) => {
                onBackendError?.(error);
                throw error;
              })
              : result;
          } catch (error) {
            onBackendError?.(error);
            throw error;
          }
        };
      }
    });
  }

  return wrap(backends);
}

module.exports = { createFallbackDatabase, shouldFallback };