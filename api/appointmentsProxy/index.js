const allowedEndpoints = {
  "listAppointments": "GET",
  "submitappointment": "POST",
};

module.exports = async function (context, req) {
  const endpoint = req.params && req.params.endpoint;
  const expectedMethod = allowedEndpoints[endpoint];

  if (!expectedMethod || req.method.toUpperCase() !== expectedMethod) {
    context.res = { status: 404, body: "Not found." };
    return;
  }

  const apiBaseUrl = process.env.APPOINTMENTS_API_BASE_URL;
  const functionKey = process.env.AZURE_FUNCTION_KEY;
  const apimSubscriptionKey = process.env.APIM_SUBSCRIPTION_KEY;

  if (!apiBaseUrl || !functionKey || !apimSubscriptionKey) {
    context.log.error("Appointment proxy configuration is incomplete.");
    context.res = { status: 500, body: "Appointment service is not configured." };
    return;
  }

  let upstreamUrl;
  try {
    upstreamUrl = new URL(`${apiBaseUrl.replace(/\/+$/, "")}/${endpoint}`);
    if (upstreamUrl.protocol !== "https:" && upstreamUrl.hostname !== "localhost") {
      throw new Error("The appointment API URL must use HTTPS.");
    }
  } catch (error) {
    context.log.error("Appointment API URL configuration is invalid.", error);
    context.res = { status: 500, body: "Appointment service is not configured." };
    return;
  }

  const requestUrl = new URL(req.url);
  upstreamUrl.search = requestUrl.search;

  const headers = {
    Accept: req.headers.accept || "application/json",
    "x-functions-key": functionKey,
    "ocp-apim-subscription-key": apimSubscriptionKey,
  };
  const options = { method: expectedMethod, headers };

  if (expectedMethod === "POST") {
    headers["Content-Type"] = req.headers["content-type"] || "application/json";
    options.body = req.rawBody || (typeof req.body === "string" ? req.body : JSON.stringify(req.body || {}));
  }

  try {
    const upstreamResponse = await fetch(upstreamUrl, options);
    const responseBody = upstreamResponse.status === 204 ? "" : await upstreamResponse.text();
    context.res = {
      status: upstreamResponse.status,
      headers: {
        "Content-Type": upstreamResponse.headers.get("content-type") || "application/json",
        "Cache-Control": "no-store",
      },
      body: responseBody,
    };
  } catch (error) {
    context.log.error("Appointment API request failed.", error);
    context.res = { status: 502, body: "Appointment service is temporarily unavailable." };
  }
};
