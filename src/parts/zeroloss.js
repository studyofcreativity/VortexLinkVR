// VortexLink Foundation — zeroloss

export async function sha256(bytes){const buf=await globalThis.crypto.subtle.digest('SHA-256',bytes);return [...new Uint8Array(buf)].map(n=>n.toString(16).padStart(2,'0')).join('');}
