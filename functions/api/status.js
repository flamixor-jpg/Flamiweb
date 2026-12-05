export async function onRequestGet({ env }) {
  return Response.json({
    configured: Boolean(env.GEMINI_API_KEY),
    model: env.GEMINI_MODEL || "gemini-2.5-flash"
  });
}
