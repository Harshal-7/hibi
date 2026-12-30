/** Something went wrong in a way that can be said to a person. The words never hold a key or an address. */
export class Trouble extends Error {}

/** A body as text, or null when it is larger than `most` bytes. It stops reading there, whatever the sender said the size is. */
export async function textUpTo({ body }: Request | Response, most: number): Promise<string | null> {
  const parts: Uint8Array[] = [];
  if (!body) return "";
  const reader = body.getReader();
  let size = 0;
  for (let part = await reader.read(); !part.done; part = await reader.read()) {
    size += part.value.length;
    if (size > most) { await reader.cancel(); return null; }
    parts.push(part.value);
  }
  return Buffer.concat(parts).toString("utf8");
}
