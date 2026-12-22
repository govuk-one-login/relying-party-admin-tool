# ADR 0004 - User Authentication

## Context

Users of the One Login Admin Tool (Admin Tool) can view and change the configuration of relying party (RP) clients. Only known, authenticated users should be able to do this, and the Admin Tool must be able to identify each user so that it can apply their permissions (see [ADR 0002](0002-database-schema.md)).

The Admin Tool needs a way to:

- authenticate users and get a stable user identifier and a verified email address
- protect the login flow against request tampering, authorisation code interception and session fixation
- make sure every user has authenticated with multi-factor authentication (MFA)
- end a user's session when they log out, both in the Admin Tool and at the identity provider
- end a user's session when the identity provider ends it, for example when an account is suspended
- keep sessions short-lived without making users log in repeatedly

## Options

### Option 1 - Use an external OpenID Connect (OIDC) provider (Selected)

The Admin Tool acts as an OIDC relying party and delegates authentication to an external OIDC provider. The provider handles credentials, multi-factor authentication and account recovery. The Admin Tool receives an ID token containing the user's subject identifier (`sub`), and calls the userinfo endpoint to get the user's email address. The Admin Tool only accepts users whose email address is verified (`email_verified` is `true`).

The Admin Tool uses the [`openid-client`](https://github.com/panva/openid-client) library rather than implementing the protocol itself. Provider metadata is fetched from the provider's discovery endpoint and cached for one hour. ID token signature validation is enforced.

The Admin Tool authenticates to the token and PAR endpoints with `private_key_jwt`. Client assertions are signed with an ES256 key held in AWS KMS, so the private key never leaves KMS and there is no client secret to store or rotate. The public key is published on the Admin Tool's JWKS endpoint, allowing automated rotation to occur.

### Option 2 - Build authentication into the Admin Tool (Discounted)

The Admin Tool would store user credentials and implement login, multi-factor authentication, password reset and account recovery itself. This would make the Admin Tool responsible for storing credentials securely and for defending against credential stuffing and account takeover. It is a large amount of security-critical work that is not the purpose of the Admin Tool, and an external OIDC provider already does it.

## Authentication flow

The Admin Tool uses the authorisation code flow with the following additions.

### JWT-Secured Authorisation Request (JAR)

The authorisation request parameters (`client_id`, `redirect_uri`, `scope`, `state`, `nonce`, `code_challenge` and `code_challenge_method`) are sent as a signed request object in the `request` parameter, as defined in [RFC 9101](https://www.rfc-editor.org/rfc/rfc9101). The request object is signed with the same KMS key used for client authentication, has the `typ` header `application/oauth-authz-req+jwt`, and expires after 5 minutes. The request object is sent to the provider using PAR (see below).

Sending the parameters unsigned was discounted. A signed request object lets the provider check that the request came from the Admin Tool and was not changed, for example by swapping the `redirect_uri` or `scope`.

### Pushed Authorisation Requests (PAR)

The Admin Tool sends the signed request object to the provider's PAR endpoint in a back-channel request, as defined in [RFC 9126](https://www.rfc-editor.org/rfc/rfc9126). The provider returns a short-lived `request_uri`, and the user is redirected to the authorisation endpoint with only `client_id` and `request_uri`.

Sending the request object in the browser redirect was discounted. Post-quantum cryptography (PQC) signatures are much larger than ES256 signatures, and would push the URL over common length limits. Using PAR gives us the agility to migrate to PQC algorithms if needed, without changing the flow.

### Proof Key for Code Exchange (PKCE)

Every authorisation request includes a PKCE code challenge using the `S256` method, as defined in [RFC 7636](https://www.rfc-editor.org/rfc/rfc7636). The code verifier is stored in the server-side session and sent with the token request.

PKCE stops an intercepted authorisation code from being exchanged by anyone who does not hold the code verifier. `state` and `nonce` are also generated per request, stored in the session and checked on callback, to protect against cross-site request forgery and ID token replay. After a successful login the session is regenerated to prevent session fixation.

### Enforcing multi-factor authentication

Because a user of the Admin Tool can change client configuration, a stolen password alone must not be enough to log in. The provider performs MFA, but the Admin Tool needs a way to require it and to check that it happened. The options below can be combined.

#### Option A - Provider policy only (Selected)

MFA is required by a policy configured at the provider, for the Admin Tool's client or for all users. The Admin Tool does not check anything itself.

This is the simplest option, but it means the Admin Tool trusts that the provider configuration is correct and stays correct. A misconfigured or removed policy would let single-factor logins through without the Admin Tool noticing. This option is not enough on its own.

#### Option B - Request and validate an Authentication Context Class Reference (ACR) (Selected)

The Admin Tool asks for a specific level of authentication and checks that the provider delivered it, as described in [OpenID Connect Core 1.0](https://openid.net/specs/openid-connect-core-1_0.html):

- The request object includes the `acr` claim as an essential claim in the `claims` parameter, with the value or values that the provider uses to mean MFA. Requesting it as essential is stronger than the `acr_values` parameter, which the provider may treat as a preference.
- After the token exchange, the Admin Tool reads the `acr` claim from the validated ID token and rejects the login if it is missing or not one of the expected values. The provider can return a lower level than was requested, so this check must not be skipped.
- The same check is applied to any ID token returned from a token refresh.

ACR values are not standardised and each provider defines its own, so the expected values must be configuration rather than code. Because the request object is signed and sent using PAR (see above), the requested `acr` never passes through the browser and cannot be removed.

#### Option C - Validate Authentication Method References (AMR)

The Admin Tool checks the `amr` claim in the ID token, which lists the methods the user authenticated with. [RFC 8176](https://www.rfc-editor.org/rfc/rfc8176) defines values such as `mfa`, `otp`, `hwk` and `pwd`. The Admin Tool would reject logins where `amr` does not show more than one factor.

`amr` cannot be requested in the same way as `acr`, so this option can only reject a login after it has happened. It is also optional for providers to return, and providers use the values inconsistently. It is useful as a fallback when a provider does not support suitable ACR values.

#### Option D - Step-up authentication for sensitive actions

For high-risk actions, the Admin Tool would send the user back to the provider with `max_age` (or `prompt=login`) and a higher `acr`. It would then check the `auth_time` and `acr` claims in the new ID token before allowing the action.

This limits the damage from a stolen session, but adds an extra redirect to sensitive journeys and more state to manage. It is not needed for the first release, and can be added later without changing the rest of the flow.

#### Proposed approach

Use Option A together with Option B. MFA is required by provider policy, and the Admin Tool also requests an MFA-level `acr` and rejects any ID token that does not contain one. Use Option C only if the chosen provider cannot return a suitable `acr`. Revisit Option D if specific actions need a higher level of assurance.

### Refresh tokens

The Admin Tool requests a refresh token at login and stores it in the server-side session, which is held in DynamoDB. The refresh token is never sent to the browser. When the access token has expired, the Admin Tool uses the refresh token to get new tokens from the token endpoint, authenticating with `private_key_jwt`. If the refresh fails, the session is destroyed and the user is sent to log in again.

Relying only on a long Admin Tool session was discounted, because the Admin Tool would not find out if the provider had revoked the user's access. Requiring a full login whenever the access token expires was discounted because access tokens are short-lived and this would interrupt users often.

### RP-initiated logout

When a user logs out, the Admin Tool destroys their session and redirects them to the provider's `end_session_endpoint`, as defined in [OpenID Connect RP-Initiated Logout 1.0](https://openid.net/specs/openid-connect-rpinitiated-1_0.html). The redirect includes the ID token from the session as `id_token_hint`, and a registered `post_logout_redirect_uri`.

Destroying only the Admin Tool session was discounted. The user would still be logged in at the provider, so selecting "Sign in" again, or another person using the same browser, would log straight back in without entering credentials.

### Back-channel logout

The Admin Tool exposes a back-channel logout endpoint, as defined in [OpenID Connect Back-Channel Logout 1.0](https://openid.net/specs/openid-connect-backchannel-1_0.html). The provider sends a signed logout token to this endpoint when a user's session at the provider ends. The Admin Tool validates the logout token's signature, `iss`, `aud`, `iat` and `events` claims, checks that it has no `nonce`, and then destroys every Admin Tool session for that `sub`. Sessions are found using the `userId` attribute on the sessions table, which is indexed for this purpose.

Front-channel logout was discounted. It relies on the provider loading the Admin Tool in a hidden iframe, which needs third-party cookies that most browsers now block, and it only works if the user's browser is open.

## Consequences

### Benefits

- The Admin Tool does not store credentials, and multi-factor authentication and account recovery are handled by the provider.
- OIDC is an open standard, so the Admin Tool is not tied to one provider. It can move to any provider that supports the same OIDC features, mostly by changing configuration rather than code.
- No long-lived client secret exists. Signing keys stay in KMS, and access to them is controlled with IAM.
- Authorisation requests cannot be changed in the browser, and intercepted authorisation codes cannot be used.
- MFA is required by the provider and checked by the Admin Tool, so a provider misconfiguration cannot silently allow single-factor logins.
- Users are logged out of the Admin Tool when their provider session ends, and logging out of the Admin Tool also ends their provider session.
- The flow uses the same standards that RPs use when integrating with One Login, so the team already understands them.
- Using PAR keeps large signed request objects out of the browser URL, so the Admin Tool can move to post-quantum (PQC) signing algorithms if needed without changing the login flow.

### Trade-offs

- The Admin Tool depends on the provider being available. If the provider is down, nobody can log in, and sessions cannot be refreshed.
- Every request object and client assertion needs a KMS signing call, which adds latency and cost. Each login needs three: the request object, and client assertions for the PAR and token endpoints.
- PAR adds a back-channel call to the provider before the user is redirected. If it fails, the user cannot start logging in.
- ACR values are specific to each provider, so the expected values must be configured per environment and kept in step with the provider's configuration.
- The provider must support JAR, PAR, PKCE, `private_key_jwt`, the `acr` claim, refresh tokens, RP-initiated logout and back-channel logout. Changing provider would require a replacement that supports the same features.
- The back-channel logout endpoint must be reachable by the provider, so it is a public endpoint that accepts unauthenticated requests. It must validate logout tokens strictly.
- Refresh tokens and ID tokens are stored in the sessions table, so the table holds sensitive data and access to it must be restricted.
