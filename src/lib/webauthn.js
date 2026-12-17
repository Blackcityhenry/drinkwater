// WebAuthn base64url <-> ArrayBuffer 轉換，俾 Fighter Auth passkey 用。
// Server 俾嘅 options 入面 challenge / user.id / credential id 係 base64url 字串，
// navigator.credentials 要 ArrayBuffer；回傳俾 server 就要轉返 base64url。

export function base64urlToBuffer(value) {
  const base64 = String(value).replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}

export function bufferToBase64url(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function prepareCredentialList(list) {
  if (!Array.isArray(list)) return list;
  return list.map((item) => ({ ...item, id: base64urlToBuffer(item.id) }));
}

export function prepareCreationOptions(options) {
  const prepared = { ...options, challenge: base64urlToBuffer(options.challenge) };
  if (options.user?.id) {
    prepared.user = { ...options.user, id: base64urlToBuffer(options.user.id) };
  }
  if (options.excludeCredentials) {
    prepared.excludeCredentials = prepareCredentialList(options.excludeCredentials);
  }
  return prepared;
}

export function prepareRequestOptions(options) {
  const prepared = { ...options, challenge: base64urlToBuffer(options.challenge) };
  if (options.allowCredentials) {
    prepared.allowCredentials = prepareCredentialList(options.allowCredentials);
  }
  return prepared;
}

export function serializeCredential(credential) {
  const { response } = credential;
  const out = {
    id: credential.id,
    rawId: bufferToBase64url(credential.rawId),
    type: credential.type,
    response: {
      clientDataJSON: bufferToBase64url(response.clientDataJSON),
    },
  };
  if (response.attestationObject) {
    out.response.attestationObject = bufferToBase64url(response.attestationObject);
  }
  if (response.authenticatorData) {
    out.response.authenticatorData = bufferToBase64url(response.authenticatorData);
  }
  if (response.signature) {
    out.response.signature = bufferToBase64url(response.signature);
  }
  if (response.userHandle) {
    out.response.userHandle = bufferToBase64url(response.userHandle);
  }
  if (typeof credential.getClientExtensionResults === 'function') {
    out.clientExtensionResults = credential.getClientExtensionResults();
  }
  return out;
}
