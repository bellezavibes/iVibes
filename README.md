# iVibes
website belleza vibes

## Appointment API configuration

The appointment UI calls the same-origin Static Web Apps API proxy at
`/api/appointments`. Configure these application settings on the Azure Static
Web App before deployment:

- `APPOINTMENTS_API_BASE_URL`: the HTTPS API Management gateway URL, including
  its API path prefix (for example, `https://<apim-name>.azure-api.net/<api-name>`).
- `AZURE_FUNCTION_KEY`: the backend Azure Functions key.
- `APIM_SUBSCRIPTION_KEY`: the API Management subscription key.

The proxy adds both keys to backend requests; neither key is exposed to
browsers. The deployment workflow publishes the `api` directory alongside the
Vite `dist` output.

For local Vite development, set `VITE_API_TARGET` to the backend host origin,
`AZURE_FUNCTION_KEY`, and `APIM_SUBSCRIPTION_KEY` in the ignored `.env` file.
