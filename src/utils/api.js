/** Safely parse a JSON fetch response without throwing HTML syntax errors. */
export async function parseJsonResponse(response, fallbackMessage) {
  const rawText = await response.text();
  if (!rawText) {
    return {};
  }
  try {
    return JSON.parse(rawText);
  } catch {
    throw new Error(fallbackMessage || `Server returned an unexpected response (${response.status}).`);
  }
}
