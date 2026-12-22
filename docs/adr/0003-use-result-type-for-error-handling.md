# ADR 0003 - Use Result Type for Error Handling

## Context

JavaScript error handling often consists of throwing exceptions and catching them with `try`/`catch`. TypeScript does not track which functions throw or what they throw, so a function signature such as `getClient(id: string): Promise<Client>` gives no indication that it can fail. Callers can forget to handle the failure, and the compiler will not warn them. A caught error is typed as `unknown`, so every `catch` block has to narrow it before it can be used.

In the One Login Admin Tool (Admin Tool), most route handlers call several things that can fail in sequence: the OIDC provider, KMS, DynamoDB and the Client Registry API. Each failure needs handling differently, for example returning a specific status code, logging context, or wrapping the error with a clearer message. With exceptions, this leads to either one large `try`/`catch` that cannot tell which call failed, or nested and repeated `try`/`catch` blocks with variables declared outside them using `let`.

### Example

Sending a request to the Client Registry API can fail in three ways: the network request fails, the API returns a non-2xx status, or the response body is not valid JSON.

With exceptions:

```typescript
let httpResponse: Response;
try {
  httpResponse = await fetch(url, options);
} catch (e) {
  throw new Error("Request to Client Registry API failed", { cause: e });
}

if (!httpResponse.ok) {
  throw new HTTPError(httpResponse.status, await httpResponse.text());
}

let body: ClientRegistryApiClientResponse;
try {
  body = await httpResponse.json();
} catch (e) {
  throw new Error("Invalid JSON from Client Registry API", { cause: e });
}

return body;
```

The signature `Promise<ClientRegistryApiClientResponse>` hides all three failure cases, and the caller must know to wrap the call in another `try`/`catch`.

With a Result type:

```typescript
const fetchResult = await Result.tryAsync(async () => fetch(url, options));
if (!fetchResult.success) {
  return fetchResult;
}

const httpResponse = fetchResult.value;
if (!httpResponse.ok) {
  return Result.failure({
    statusCode: httpResponse.status,
    responseText: await httpResponse.text(),
    responseHeaders: httpResponse.headers,
  });
}

const jsonParseResponse = await Result.tryAsync<T>(async () =>
  httpResponse.json()
);
if (!jsonParseResponse.success) {
  return Result.failure(
    new Error("Invalid JSON from Client Registry API", {
      cause: jsonParseResponse.error,
    })
  );
}

return Result.success(jsonParseResponse.value);
```

The signature `Promise<Result<T, HTTPFailure | Error>>` states that the function can fail and what the failure looks like. The compiler will not let the caller read `.value` until it has checked `.success`.

## Options

### Option 1 - Use a custom Result type (Selected)

Define a small discriminated union in `src/models/result.ts`:

```typescript
export type Success<T> = { success: true; value: T };
export type Failure<E> = { success: false; error: E };
export type Result<T, E = Error> = Success<T> | Failure<E>;
```

Alongside it, a `Result` object provides helpers:

- `Result.success(value)` and `Result.failure(error)` to construct results.
- `Result.try(fn)` and `Result.tryAsync(fn)` to wrap code that throws (third-party libraries, `fetch`, `JSON.parse`, AWS SDK calls) and convert any thrown value into a `Failure<Error>`.
- `Result.flatTryAsync(fn)` to wrap a function that already returns a `Result` but may also throw, without producing a `Result` of a `Result`.

Functions that can fail return a `Result` rather than throwing. Callers check `result.success` and either return early with the failure or continue with `result.value`. Custom Vitest matchers, `toBeSuccess` and `toBeFailure`, are registered in `src/setup-unit-tests.ts` so tests can assert on results directly.

The type is around 50 lines with no dependencies, and uses only TypeScript features the team already knows.

#### Handling errors up the chain

A caller cannot get the value out of a `Result` without first checking `success`. Once it has checked, it has two choices: handle the failure there, or return it. If it returns the failure, its own return type has to be a `Result` too, so the next caller up has the same two choices. The possibility of failure stays visible in every signature until a layer deals with it, which is usually the route handler that turns it into an HTTP response.

For example, the JWKS endpoint gets its signing key from KMS through three layers:

```typescript
// src/oidc/oidc-kms-service.ts - can fail, so returns a Result
export const getPublicKeyInfo = async (
  keyIdOrAlias: string
): Promise<Result<{ rawPublicKey: Uint8Array; hashedKeyId: string }>> => { ... };

// src/routes/jwks-router.ts - cannot handle the failure itself, so passes it up
const getKeyFromKms = async (): Promise<Result<JWK>> => {
  const publicKeyResult = await Result.flatTryAsync(() =>
    getPublicKeyInfo(getOidcSigningKeyAlias())
  );

  if (!publicKeyResult.success) {
    return publicKeyResult;
  }
  ...
  return Result.success(jwk);
};

// src/routes/jwks-router.ts - the route handler deals with the failure
router.get(PATH_NAMES.OIDC_JWKS, async (_req, res) => {
  const oidcJwkResult = await getKeyFromKms();

  if (!oidcJwkResult.success) {
    res.status(500).json({ message: "Internal server error" });
    return;
  }
  ...
});
```

If `getKeyFromKms` returned `Promise<JWK>` instead, the code would not compile. It could not return `publicKeyResult` on failure, and it could not read `publicKeyResult.value` without the check. With exceptions, `getKeyFromKms` could have left out any error handling and still compiled, and the route handler would have no sign that it needed a `try`/`catch`.

A layer can also add context to the failure before passing it up. For example, `addClient` in `src/adapters/api-client-storage-service.ts` wraps errors from `sendRequest` with `new Error("Failed to create client in Client Registry: ...", { cause })`. The error type in the signature can change between layers, for example from `HTTPFailure | Error` in `sendRequest` to `Error` in `addClient`.

### Option 2 - Continue throwing exceptions (Discounted)

Keep using `throw` and `try`/`catch`. This needs no new code and is what most JavaScript developers expect. However, failure cases are invisible in function signatures, the compiler does not check that they are handled, and caught errors are `unknown`. For handlers that make several fallible calls in a row, this makes it hard to see which call failed and to handle each one differently.

### Option 3 - Use a library such as `neverthrow` (Discounted)

Libraries like `neverthrow` provide a Result type with a chaining API (`map`, `andThen`, `match`) and lint rules to enforce that results are handled. They are more complete than a custom type, but they add a runtime dependency and a functional programming style the team does not otherwise use. The Admin Tool only needs to construct results, wrap throwing code and check for success, which a small custom type covers. If chaining becomes a common need, this option can be revisited.

## Consequences

### Benefits

- Function signatures show whether a function can fail and the type of its error, for example `Result<T, HTTPFailure | Error>`.
- The compiler stops callers reading `.value` before they have checked `.success`.
- Failures have to be handled or passed up explicitly at each layer, so they cannot reach a route handler unnoticed.
- Each fallible step is handled where it happens, with early returns instead of nested `try`/`catch` blocks.
- Errors can be wrapped with context using `new Error(message, { cause })` as they pass up through the layers.
- Tests can assert on outcomes with `toBeSuccess` and `toBeFailure` instead of `expect(...).rejects`.

### Trade-offs

- Code is more verbose: every call that returns a `Result` needs an `if (!result.success)` check.
- Exceptions can still happen. Third-party code and bugs can throw, so code at the boundaries must be wrapped with `Result.try`, `Result.tryAsync` or `Result.flatTryAsync`, and Express error handling is still needed as a fallback.
- The compiler does not force a caller to look at a returned `Result` at all. A caller that ignores the return value of a function that only performs a side effect will silently ignore its failure.
- Developers new to the codebase need to learn the convention, and must be consistent: a function that both returns a `Result` and throws gives callers two failure paths to handle.
- There is a mix of styles while existing code that throws is migrated.
